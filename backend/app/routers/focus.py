from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Activity, Document, FocusSession, Unit, User, utcnow
from ..schemas import FocusActionIn, FocusStartIn
from ..serializers import focus_elapsed, focus_payload

router = APIRouter(prefix="/api/focus", tags=["focus"])


def _accumulate(session: FocusSession) -> None:
    if session.status == "running" and session.last_resumed_at:
        session.elapsed_sec += max(0, int((utcnow() - session.last_resumed_at).total_seconds()))
    session.last_resumed_at = None


def _owned_session(db: Session, user: User, session_id: int) -> FocusSession:
    session = (
        db.query(FocusSession)
        .filter(FocusSession.id == session_id, FocusSession.user_id == user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Focus session not found")
    return session


def _active(db: Session, user: User) -> FocusSession | None:
    return (
        db.query(FocusSession)
        .filter(FocusSession.user_id == user.id, FocusSession.status.in_(["running", "paused"]))
        .order_by(FocusSession.id.desc())
        .first()
    )


@router.post("")
def start_session(payload: FocusStartIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    previous = _active(db, user)
    if previous:
        _accumulate(previous)
        previous.status = "ended"
        previous.ended_at = utcnow()

    unit = None
    if payload.unit_id:
        unit = (
            db.query(Unit)
            .join(Document, Document.id == Unit.document_id)
            .filter(Unit.id == payload.unit_id, Document.user_id == user.id)
            .first()
        )
        if not unit:
            raise HTTPException(status_code=404, detail="Learning unit not found")

    session = FocusSession(
        user_id=user.id,
        document_id=unit.document_id if unit else None,
        unit_id=unit.id if unit else None,
        goal=payload.goal or (unit.title if unit else "Focused study"),
        duration_sec=payload.duration_sec,
        elapsed_sec=0,
        status="running",
        started_at=utcnow(),
        last_resumed_at=utcnow(),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return focus_payload(session)


@router.get("/active")
def get_active(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = _active(db, user)
    return {"session": focus_payload(session) if session else None}


@router.get("")
def list_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = (
        db.query(FocusSession)
        .filter(FocusSession.user_id == user.id, FocusSession.status.in_(["ended", "completed"]))
        .order_by(FocusSession.id.desc())
        .limit(10)
        .all()
    )
    return [focus_payload(s) for s in sessions]


@router.patch("/{session_id}")
def update_session(
    session_id: int,
    payload: FocusActionIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _owned_session(db, user, session_id)
    action = payload.action

    if action == "pause":
        if session.status == "running":
            _accumulate(session)
            session.status = "paused"
    elif action == "resume":
        if session.status == "paused":
            session.status = "running"
            session.last_resumed_at = utcnow()
    elif action in ("end", "complete"):
        _accumulate(session)
        session.status = "completed" if action == "complete" else "ended"
        session.ended_at = utcnow()
        minutes = max(1, round(session.elapsed_sec / 60))
        db.add(
            Activity(
                user_id=user.id,
                type="focus",
                description=f"Focused for {minutes} min \u2014 \u201c{session.goal}\u201d",
                meta={"session_id": session.id, "elapsed_sec": session.elapsed_sec},
            )
        )
    else:
        raise HTTPException(status_code=400, detail="Unknown action")

    db.commit()
    db.refresh(session)
    return focus_payload(session)
