from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Document, Unit, User
from ..schemas import AssistantIn
from ..services.ai import assistant_reply

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("")
def chat(payload: AssistantIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    unit = (
        db.query(Unit)
        .join(Document, Document.id == Unit.document_id)
        .filter(Unit.id == payload.unit_id, Document.user_id == user.id)
        .first()
    )
    if not unit:
        raise HTTPException(status_code=404, detail="Learning unit not found")
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Please type a question.")

    history = [
        {"role": str(m.get("role", "user"))[:20], "content": str(m.get("content", ""))[:1500]}
        for m in payload.history[-8:]
        if isinstance(m, dict)
    ]
    reply = assistant_reply(payload.message.strip()[:1500], unit.title, unit.content, user.profile, history)
    return {
        "reply": reply,
        "source": {"unit_title": unit.title, "source_ref": unit.source_ref, "document_id": unit.document_id},
    }
