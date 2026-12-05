from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Document, Unit, User
from ..schemas import ActionIn
from ..services.ai import simplify_text

router = APIRouter(prefix="/api/actions", tags=["actions"])

LABELS = {
    "simplify": "Simplified explanation",
    "explain": "Clear explanation",
    "summary": "Section summary",
    "example": "Example",
    "term": "Plain-language meaning",
}


@router.post("")
def run_action(payload: ActionIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    unit = (
        db.query(Unit)
        .join(Document, Document.id == Unit.document_id)
        .filter(Unit.id == payload.unit_id, Document.user_id == user.id)
        .first()
    )
    if not unit:
        raise HTTPException(status_code=404, detail="Learning unit not found")
    text = (payload.text or unit.content or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="There is no text to transform.")
    result = simplify_text(text[:6000], payload.action, user.profile)
    return {"action": payload.action, "label": LABELS[payload.action], "result": result}
