from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Activity, Document, Progress, QuizAttempt, Unit, User
from ..serializers import document_summary, focus_elapsed, iso
from ..models import FocusSession

router = APIRouter(prefix="/api/progress", tags=["progress"])


def _docs_with_units(db: Session, user: User):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.created_at.desc()).all()
    if not docs:
        return [], {}, {}
    units = db.query(Unit).filter(Unit.document_id.in_([d.id for d in docs])).order_by(Unit.order_index).all()
    progress = db.query(Progress).filter(Progress.user_id == user.id).all()
    units_by_doc: dict[int, list[Unit]] = {}
    for unit in units:
        units_by_doc.setdefault(unit.document_id, []).append(unit)
    progress_map = {p.unit_id: p for p in progress}
    return docs, units_by_doc, progress_map


@router.get("/stats")
def stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs, units_by_doc, progress_map = _docs_with_units(db, user)
    all_units = [u for units in units_by_doc.values() for u in units]
    completed = sum(1 for u in all_units if progress_map.get(u.id) and progress_map[u.id].completed)

    sessions = (
        db.query(FocusSession)
        .filter(FocusSession.user_id == user.id, FocusSession.status.in_(["ended", "completed"]))
        .all()
    )
    study_seconds = sum(focus_elapsed(s) for s in sessions)

    attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user.id).order_by(QuizAttempt.id.desc()).all()
    avg_accuracy = round(sum(a.accuracy for a in attempts) / len(attempts)) if attempts else None

    revision: list[str] = []
    for attempt in attempts[:5]:
        for result in attempt.results or []:
            if not result.get("correct") and result.get("concept") and result["concept"] not in revision:
                revision.append(result["concept"])

    activities = (
        db.query(Activity)
        .filter(Activity.user_id == user.id)
        .order_by(Activity.id.desc())
        .limit(8)
        .all()
    )

    return {
        "units_completed": completed,
        "units_total": len(all_units),
        "sessions": len(sessions),
        "study_minutes": round(study_seconds / 60),
        "avg_accuracy": avg_accuracy,
        "quiz_attempts": len(attempts),
        "revision": revision[:8],
        "documents": [document_summary(doc, units_by_doc.get(doc.id, []), progress_map) for doc in docs],
        "activity": [
            {"id": a.id, "type": a.type, "description": a.description, "created_at": iso(a.created_at)}
            for a in activities
        ],
    }


@router.get("/up-next")
def up_next(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs, units_by_doc, progress_map = _docs_with_units(db, user)
    items = []
    for doc in docs:
        for unit in units_by_doc.get(doc.id, []):
            record = progress_map.get(unit.id)
            if not record or not record.completed:
                items.append(
                    {
                        "unit_id": unit.id,
                        "unit_title": unit.title,
                        "document_id": doc.id,
                        "document_title": doc.title,
                        "est_minutes": unit.est_minutes,
                    }
                )
        if len(items) >= 4:
            break
    return items[:4]


@router.get("/resume")
def resume(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    latest = (
        db.query(Progress)
        .filter(Progress.user_id == user.id)
        .order_by(Progress.last_viewed_at.desc())
        .first()
    )
    if not latest:
        return {"resume": None}
    unit = db.get(Unit, latest.unit_id)
    doc = db.get(Document, latest.document_id)
    if not unit or not doc:
        return {"resume": None}

    units = db.query(Unit).filter(Unit.document_id == doc.id).order_by(Unit.order_index).all()
    progress_rows = db.query(Progress).filter(Progress.user_id == user.id, Progress.document_id == doc.id).all()
    progress_map = {p.unit_id: p for p in progress_rows}
    completed = sum(1 for u in units if progress_map.get(u.id) and progress_map[u.id].completed)
    current_record = progress_map.get(unit.id)
    current_completed = bool(current_record and current_record.completed)

    next_unit = None
    if current_completed:
        next_unit = next(
            (u for u in units if u.order_index > unit.order_index and not (progress_map.get(u.id) and progress_map[u.id].completed)),
            None,
        )
    next_unit = next_unit or (None if current_completed else unit)

    last_completed = (
        db.query(Progress)
        .filter(Progress.user_id == user.id, Progress.document_id == doc.id, Progress.completed.is_(True))
        .order_by(Progress.last_viewed_at.desc())
        .first()
    )
    last_completed_unit = db.get(Unit, last_completed.unit_id) if last_completed else None

    return {
        "resume": {
            "document_id": doc.id,
            "document_title": doc.title,
            "unit_id": unit.id,
            "unit_title": unit.title,
            "completed": current_completed,
            "completed_count": completed,
            "unit_count": len(units),
            "position": current_record.position if current_record else 0.0,
            "concepts": (last_completed_unit.key_concepts if last_completed_unit else unit.key_concepts) or [],
            "last_completed_title": last_completed_unit.title if last_completed_unit else None,
            "next_unit_id": next_unit.id if next_unit else None,
            "next_unit_title": next_unit.title if next_unit else None,
            "last_viewed_at": iso(latest.last_viewed_at),
            "next_action": (
                f"Continue \u201c{next_unit.title}\u201d" if next_unit else "Review this chapter or try a practice quiz"
            ),
        }
    }


@router.get("/activity")
def activity(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(Activity)
        .filter(Activity.user_id == user.id)
        .order_by(Activity.id.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": a.id,
            "type": a.type,
            "description": a.description,
            "created_at": iso(a.created_at),
        }
        for a in rows
    ]
