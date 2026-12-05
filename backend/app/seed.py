from sqlalchemy.orm import Session

from .auth import hash_password
from .content_bank import SAMPLE_TITLE, SAMPLE_UNITS, check_for
from .models import Activity, Chapter, Document, Preference, Unit, User
from .serializers import default_prefs

DEMO_PASSWORD = "scale1234"

DEMO_ACCOUNTS = [
    {"username": "Maya", "email": "adhd@scale.demo", "profile": "adhd"},
    {"username": "Leo", "email": "dyslexia@scale.demo", "profile": "dyslexia"},
    {"username": "Noor", "email": "autism@scale.demo", "profile": "autism"},
]


def seed(db: Session) -> None:
    for account in DEMO_ACCOUNTS:
        user = db.query(User).filter(User.email == account["email"]).first()
        if user is None:
            user = User(
                username=account["username"],
                email=account["email"],
                password_hash=hash_password(DEMO_PASSWORD),
                profile=account["profile"],
            )
            db.add(user)
            db.flush()
            db.add(Preference(user_id=user.id, data=default_prefs(account["profile"])))

        has_sample = (
            db.query(Document)
            .filter(Document.user_id == user.id, Document.title == SAMPLE_TITLE)
            .first()
        )
        if has_sample is None:
            _create_sample_document(db, user)
    db.commit()


def _create_sample_document(db: Session, user: User) -> None:
    doc = Document(
        user_id=user.id,
        title=SAMPLE_TITLE,
        filename="human-digestive-system.pdf",
        stored_path="seed://human-digestive-system",
        mime="application/pdf",
        status="ready",
        page_count=8,
    )
    db.add(doc)
    db.flush()

    chapter = Chapter(document_id=doc.id, title=SAMPLE_TITLE, order_index=0)
    db.add(chapter)
    db.flush()

    for index, data in enumerate(SAMPLE_UNITS):
        db.add(
            Unit(
                document_id=doc.id,
                chapter_id=chapter.id,
                title=data["title"],
                intro=data["intro"],
                content=data["content"],
                order_index=index,
                est_minutes=data["est_minutes"],
                source_ref=data["source_ref"],
                key_concepts=data["key_concepts"],
                images=data["images"],
                check=check_for(data["title"]),
            )
        )

    db.add(
        Activity(
            user_id=user.id,
            type="upload",
            description=f"Added \u201c{SAMPLE_TITLE}\u201d",
            meta={"document_id": doc.id},
        )
    )
