from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import create_token, get_current_user, hash_password, verify_password
from ..db import get_db
from ..models import Preference, User
from ..schemas import LoginIn, ProfileIn, RegisterIn
from ..serializers import default_prefs, user_payload

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register")
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = User(
        username=payload.username.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        profile=payload.profile,
    )
    db.add(user)
    db.flush()
    prefs = Preference(user_id=user.id, data=default_prefs(payload.profile))
    db.add(prefs)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user.id), "user": user_payload(user, prefs)}


@router.post("/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    prefs = db.get(Preference, user.id)
    return {"token": create_token(user.id), "user": user_payload(user, prefs)}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.get(Preference, user.id)
    if prefs is None:
        prefs = Preference(user_id=user.id, data=default_prefs(user.profile))
        db.add(prefs)
        db.commit()
    return user_payload(user, prefs)


@router.patch("/profile")
def update_profile(payload: ProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.profile = payload.profile
    db.commit()
    prefs = db.get(Preference, user.id)
    return user_payload(user, prefs)
