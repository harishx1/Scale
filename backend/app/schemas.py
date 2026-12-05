from typing import Literal

from pydantic import BaseModel, EmailStr, Field

Profile = Literal["adhd", "dyslexia", "autism"]


class RegisterIn(BaseModel):
    username: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str
    profile: Profile


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    profile: Profile


class PrefsIn(BaseModel):
    settings: dict


class PositionIn(BaseModel):
    position: float = 0.0


class FocusStartIn(BaseModel):
    unit_id: int | None = None
    goal: str = ""
    duration_sec: int = Field(default=1200, ge=60, le=7200)


class FocusActionIn(BaseModel):
    action: Literal["pause", "resume", "end", "complete"]


class QuizGenerateIn(BaseModel):
    unit_id: int
    difficulty: Literal["basic", "intermediate", "advanced"] = "intermediate"
    count: int = Field(default=5, ge=3, le=10)
    types: list[Literal["mcq", "tf", "fill"]] = ["mcq", "tf", "fill"]


class QuizAnswerIn(BaseModel):
    question_id: int
    answer: str


class QuizFinishIn(BaseModel):
    answers: dict[str, str]


class AssistantIn(BaseModel):
    unit_id: int
    message: str
    history: list[dict] = []


class ActionIn(BaseModel):
    unit_id: int
    action: Literal["simplify", "explain", "summary", "example", "term"]
    text: str | None = None
