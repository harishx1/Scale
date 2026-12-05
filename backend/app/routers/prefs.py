from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Preference, User
from ..schemas import PrefsIn
from ..serializers import default_prefs

router = APIRouter(prefix="/api/prefs", tags=["prefs"])

ALLOWED_KEYS = {
    "theme",
    "fontSize",
    "fontFamily",
    "lineSpacing",
    "paragraphSpacing",
    "readingRuler",
    "reduceMotion",
    "sounds",
    "notifications",
    "lowStimulation",
    "audioSpeed",
    "focusDuration",
    "breakDuration",
    "breaksEnabled",
    "showFocusHints",
}


@router.get("")
def get_prefs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.get(Preference, user.id)
    if prefs is None:
        prefs = Preference(user_id=user.id, data=default_prefs(user.profile))
        db.add(prefs)
        db.commit()
    return prefs.data


@router.put("")
def update_prefs(payload: PrefsIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.get(Preference, user.id)
    if prefs is None:
        prefs = Preference(user_id=user.id, data=default_prefs(user.profile))
        db.add(prefs)
    merged = dict(prefs.data or {})
    for key, value in payload.settings.items():
        if key in ALLOWED_KEYS:
            merged[key] = value
    prefs.data = merged
    db.commit()
    return merged
