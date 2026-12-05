import random

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..content_bank import QUIZ_BANK
from ..db import get_db
from ..models import Activity, Document, Question, Quiz, QuizAttempt, Unit, User
from ..schemas import QuizAnswerIn, QuizFinishIn, QuizGenerateIn
from ..serializers import iso
from ..services.ai import generate_questions
from ..services.quiz import is_correct

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


def _owned_unit(db: Session, user: User, unit_id: int) -> Unit:
    unit = (
        db.query(Unit)
        .join(Document, Document.id == Unit.document_id)
        .filter(Unit.id == unit_id, Document.user_id == user.id)
        .first()
    )
    if not unit:
        raise HTTPException(status_code=404, detail="Learning unit not found")
    return unit


def _owned_quiz(db: Session, user: User, quiz_id: int) -> Quiz:
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == user.id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz


@router.post("/generate")
def generate(payload: QuizGenerateIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    unit = _owned_unit(db, user, payload.unit_id)
    count = payload.count
    types = payload.types or ["mcq", "tf", "fill"]

    curated = QUIZ_BANK.get(unit.title, [])
    matching = [q for q in curated if q["type"] in types]
    preferred = [q for q in matching if q.get("difficulty") == payload.difficulty]
    others = [q for q in matching if q.get("difficulty") != payload.difficulty]
    random.shuffle(preferred)
    random.shuffle(others)
    selected = preferred + others

    seen_prompts = {q["prompt"] for q in selected[:count]}
    if len(selected) < count:
        generated = generate_questions(unit.title, unit.content, payload.difficulty, count - len(selected), types)
        for question in generated:
            if question["prompt"] not in seen_prompts:
                selected.append(question)
                seen_prompts.add(question["prompt"])

    selected = selected[:count]
    if not selected:
        raise HTTPException(status_code=422, detail="Could not generate questions for this unit.")

    quiz = Quiz(
        user_id=user.id,
        document_id=unit.document_id,
        unit_id=unit.id,
        difficulty=payload.difficulty,
    )
    db.add(quiz)
    db.flush()
    for item in selected:
        db.add(
            Question(
                quiz_id=quiz.id,
                type=item["type"],
                prompt=item["prompt"],
                options=item.get("options", []),
                answer=item["answer"],
                explanation=item.get("explanation", ""),
                concept=item.get("concept", ""),
            )
        )
    db.commit()
    db.refresh(quiz)

    return {
        "quiz": {"id": quiz.id, "difficulty": quiz.difficulty, "unit_id": unit.id, "unit_title": unit.title},
        "questions": [
            {"id": q.id, "type": q.type, "prompt": q.prompt, "options": q.options or [], "concept": q.concept}
            for q in quiz.questions
        ],
    }


@router.get("/{quiz_id}")
def get_quiz(quiz_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    quiz = _owned_quiz(db, user, quiz_id)
    unit = db.get(Unit, quiz.unit_id)
    return {
        "quiz": {"id": quiz.id, "difficulty": quiz.difficulty, "unit_id": quiz.unit_id, "unit_title": unit.title if unit else ""},
        "questions": [
            {"id": q.id, "type": q.type, "prompt": q.prompt, "options": q.options or [], "concept": q.concept}
            for q in quiz.questions
        ],
    }


@router.post("/{quiz_id}/answer")
def check_answer(
    quiz_id: int,
    payload: QuizAnswerIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quiz = _owned_quiz(db, user, quiz_id)
    question = next((q for q in quiz.questions if q.id == payload.question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    correct = is_correct(question.type, question.answer, payload.answer)
    return {
        "correct": correct,
        "correct_answer": question.answer,
        "explanation": question.explanation,
        "concept": question.concept,
    }


@router.post("/{quiz_id}/finish")
def finish_quiz(
    quiz_id: int,
    payload: QuizFinishIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quiz = _owned_quiz(db, user, quiz_id)
    questions = quiz.questions
    if not questions:
        raise HTTPException(status_code=400, detail="This quiz has no questions.")

    results = []
    score = 0
    for question in questions:
        given = payload.answers.get(str(question.id), "")
        correct = is_correct(question.type, question.answer, given)
        if correct:
            score += 1
        results.append(
            {
                "question_id": question.id,
                "prompt": question.prompt,
                "correct": correct,
                "your_answer": given,
                "correct_answer": question.answer,
                "explanation": question.explanation,
                "concept": question.concept,
            }
        )

    total = len(questions)
    accuracy = round(score / total * 100) if total else 0
    attempt = QuizAttempt(
        user_id=user.id,
        quiz_id=quiz.id,
        unit_id=quiz.unit_id,
        answers=payload.answers,
        results=results,
        score=score,
        total=total,
        accuracy=float(accuracy),
    )
    db.add(attempt)
    unit = db.get(Unit, quiz.unit_id)
    db.add(
        Activity(
            user_id=user.id,
            type="quiz",
            description=f"Scored {score}/{total} on \u201c{unit.title if unit else 'a quiz'}\u201d",
            meta={"quiz_id": quiz.id, "accuracy": accuracy},
        )
    )
    db.commit()
    db.refresh(attempt)

    revision = []
    for result in results:
        if not result["correct"] and result["concept"] and result["concept"] not in revision:
            revision.append(result["concept"])

    return {
        "attempt_id": attempt.id,
        "unit_id": quiz.unit_id,
        "unit_title": unit.title if unit else "",
        "score": score,
        "total": total,
        "accuracy": accuracy,
        "results": results,
        "revision": revision,
        "created_at": iso(attempt.created_at),
    }


@router.get("/attempts/recent", include_in_schema=False)
@router.get("/attempts")
def recent_attempts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.id.desc())
        .limit(10)
        .all()
    )
    units = {u.id: u.title for u in db.query(Unit).filter(Unit.id.in_([r.unit_id for r in rows])).all()} if rows else {}
    return [
        {
            "id": r.id,
            "unit_id": r.unit_id,
            "unit_title": units.get(r.unit_id, ""),
            "score": r.score,
            "total": r.total,
            "accuracy": r.accuracy,
            "created_at": iso(r.created_at),
        }
        for r in rows
    ]
