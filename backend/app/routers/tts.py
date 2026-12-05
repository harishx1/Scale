from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from ..auth import get_current_user
from ..config import SARVAM_TTS_SPEAKER
from ..models import User
from ..services import tts

router = APIRouter(prefix="/api/tts", tags=["tts"])


class SpeechIn(BaseModel):
    text: str = Field(min_length=1, max_length=2400)
    pace: float = Field(default=1.0, ge=0.5, le=2.0)


@router.get("/status")
def status(user: User = Depends(get_current_user)):
    return {
        "available": tts.available(),
        "speaker": SARVAM_TTS_SPEAKER if tts.available() else None,
    }


@router.post("")
def speak(payload: SpeechIn, user: User = Depends(get_current_user)):
    if not tts.available():
        raise HTTPException(status_code=503, detail="Natural voice is not configured.")
    audio = tts.synthesize(payload.text, payload.pace)
    if not audio:
        raise HTTPException(status_code=502, detail="Natural voice is unavailable right now.")
    return Response(
        content=audio,
        media_type="audio/wav",
        headers={"Cache-Control": "private, max-age=86400"},
    )
