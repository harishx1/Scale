from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Activity, Chapter, Document, Progress, Unit, User, utcnow
from ..schemas import PositionIn
from ..serializers import iso, unit_payload

router = APIRouter(prefix="/api", tags=["content"])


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


def _upsert_progress(db: Session, user: User, unit: Unit) -> Progress:
    """Create or touch the progress row atomically.

    Two requests can open the same unit at once (React Strict Mode does this in
    development). A read-then-insert race makes SQLite reject the second write,
    so use the dialect's native upsert when available.
    """
    now = utcnow()
    dialect = db.get_bind().dialect.name
    insert_fn = None
    if dialect == "sqlite":
        from sqlalchemy.dialects.sqlite import insert as insert_fn  # type: ignore[no-redef]
    elif dialect == "postgresql":
        from sqlalchemy.dialects.postgresql import insert as insert_fn  # type: ignore[no-redef]

    if insert_fn is not None:
        statement = (
            insert_fn(Progress)
            .values(
                user_id=user.id,
                document_id=unit.document_id,
                unit_id=unit.id,
                completed=False,
                position=0.0,
                last_viewed_at=now,
            )
            .on_conflict_do_update(
                index_elements=["user_id", "unit_id"],
                set_={"last_viewed_at": now},
            )
        )
        db.execute(statement)
        db.flush()
        return (
            db.query(Progress)
            .filter(Progress.user_id == user.id, Progress.unit_id == unit.id)
            .one()
        )

    record = (
        db.query(Progress)
        .filter(Progress.user_id == user.id, Progress.unit_id == unit.id)
        .first()
    )
    if record is None:
        record = Progress(user_id=user.id, document_id=unit.document_id, unit_id=unit.id)
        db.add(record)
        try:
            # Flush now so two simultaneous first views cannot both insert.
            db.flush()
        except IntegrityError:
            db.rollback()
            record = (
                db.query(Progress)
                .filter(Progress.user_id == user.id, Progress.unit_id == unit.id)
                .first()
            )
            if record is None:
                raise
    record.last_viewed_at = utcnow()
    return record


@router.get("/units/{unit_id}")
def get_unit(unit_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    unit = _owned_unit(db, user, unit_id)
    doc = db.get(Document, unit.document_id)
    chapter = db.get(Chapter, unit.chapter_id) if unit.chapter_id else None
    siblings = db.query(Unit).filter(Unit.document_id == unit.document_id).order_by(Unit.order_index).all()
    index = next((i for i, u in enumerate(siblings) if u.id == unit.id), 0)
    previous = siblings[index - 1] if index > 0 else None
    following = siblings[index + 1] if index + 1 < len(siblings) else None

    record = _upsert_progress(db, user, unit)
    db.commit()
    db.refresh(record)

    completed_count = (
        db.query(Progress)
        .filter(Progress.user_id == user.id, Progress.document_id == unit.document_id, Progress.completed.is_(True))
        .count()
    )
    return {
        **unit_payload(unit, record),
        "chapter_title": chapter.title if chapter else doc.title,
        "document_title": doc.title,
        "document_unit_count": len(siblings),
        "document_completed_count": completed_count,
        "unit_index": index + 1,
        "previous": {"id": previous.id, "title": previous.title} if previous else None,
        "next": {"id": following.id, "title": following.title} if following else None,
        "last_viewed_at": iso(record.last_viewed_at),
    }


@router.post("/units/{unit_id}/complete")
def complete_unit(unit_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    unit = _owned_unit(db, user, unit_id)
    record = _upsert_progress(db, user, unit)
    was_complete = record.completed
    record.completed = True
    record.position = 1.0
    if not was_complete:
        db.add(
            Activity(
                user_id=user.id,
                type="unit_complete",
                description=f"Completed \u201c{unit.title}\u201d",
                meta={"unit_id": unit.id, "document_id": unit.document_id},
            )
        )
    following = (
        db.query(Unit)
        .filter(Unit.document_id == unit.document_id, Unit.order_index > unit.order_index)
        .order_by(Unit.order_index)
        .first()
    )
    db.commit()
    return {
        "completed": True,
        "next_unit_id": following.id if following else None,
        "next_unit_title": following.title if following else None,
    }


@router.post("/units/{unit_id}/position")
def save_position(
    unit_id: int,
    payload: PositionIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    unit = _owned_unit(db, user, unit_id)
    record = _upsert_progress(db, user, unit)
    if not record.completed:
        record.position = max(0.0, min(1.0, payload.position))
    db.commit()
    return {"ok": True, "position": record.position}
