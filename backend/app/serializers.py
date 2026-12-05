from sqlalchemy.orm import Session

from .models import FocusSession, Preference, Unit, User, utcnow


def iso(dt) -> str | None:
    if dt is None:
        return None
    return dt.isoformat()


def default_prefs(profile: str) -> dict:
    prefs = {
        "theme": "light",
        "fontSize": 1.0,
        "fontFamily": "inter",
        "lineSpacing": 1.65,
        "paragraphSpacing": 1.0,
        "readingRuler": False,
        "reduceMotion": False,
        "sounds": True,
        "notifications": True,
        "lowStimulation": False,
        "audioSpeed": 1.0,
        "focusDuration": 20,
        "breakDuration": 5,
        "breaksEnabled": True,
        "showFocusHints": True,
    }
    if profile == "dyslexia":
        prefs.update(
            {
                "fontFamily": "atkinson",
                "fontSize": 1.05,
                "lineSpacing": 1.85,
                "readingRuler": True,
            }
        )
    elif profile == "autism":
        prefs.update(
            {
                "reduceMotion": True,
                "sounds": False,
                "lowStimulation": True,
                "theme": "cream",
            }
        )
    elif profile == "adhd":
        prefs.update({"focusDuration": 15})
    return prefs


def user_payload(user: User, prefs: Preference | None) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "profile": user.profile,
        "created_at": iso(user.created_at),
        "prefs": prefs.data if prefs else default_prefs(user.profile),
    }


def unit_summary(unit: Unit, progress) -> dict:
    return {
        "id": unit.id,
        "title": unit.title,
        "intro": unit.intro,
        "est_minutes": unit.est_minutes,
        "source_ref": unit.source_ref,
        "order_index": unit.order_index,
        "key_concepts": unit.key_concepts or [],
        "image_count": len(unit.images or []),
        "completed": bool(progress and progress.completed),
        "position": (progress.position if progress else 0.0),
    }


def unit_payload(unit: Unit, progress) -> dict:
    return {
        **unit_summary(unit, progress),
        "content": unit.content,
        "images": unit.images or [],
        "check": unit.check,
        "document_id": unit.document_id,
        "chapter_id": unit.chapter_id,
    }


def focus_elapsed(session: FocusSession) -> int:
    elapsed = session.elapsed_sec
    if session.status == "running" and session.last_resumed_at:
        elapsed += max(0, int((utcnow() - session.last_resumed_at).total_seconds()))
    return elapsed


def focus_payload(session: FocusSession) -> dict:
    elapsed = focus_elapsed(session)
    return {
        "id": session.id,
        "unit_id": session.unit_id,
        "document_id": session.document_id,
        "goal": session.goal,
        "duration_sec": session.duration_sec,
        "elapsed_sec": elapsed,
        "remaining_sec": max(0, session.duration_sec - elapsed),
        "status": session.status,
        "started_at": iso(session.started_at),
        "last_resumed_at": iso(session.last_resumed_at),
        "ended_at": iso(session.ended_at),
    }


def document_summary(doc, units: list[Unit], progress_map: dict[int, object]) -> dict:
    completed = sum(1 for u in units if progress_map.get(u.id) and progress_map[u.id].completed)
    cover = None
    for unit in units:
        if unit.images:
            cover = unit.images[0].get("src")
            break
    last_viewed = None
    for unit in units:
        record = progress_map.get(unit.id)
        if record and record.last_viewed_at and (last_viewed is None or record.last_viewed_at > last_viewed):
            last_viewed = record.last_viewed_at
    return {
        "id": doc.id,
        "title": doc.title,
        "filename": doc.filename,
        "status": doc.status,
        "page_count": doc.page_count,
        "created_at": iso(doc.created_at),
        "unit_count": len(units),
        "completed_count": completed,
        "cover": cover,
        "last_studied": iso(last_viewed),
    }
