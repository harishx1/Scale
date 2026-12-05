import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import MAX_UPLOAD_MB, UPLOAD_DIR
from ..db import get_db
from ..models import Activity, Chapter, Document, Progress, Unit, User
from ..serializers import document_summary, iso, unit_summary
from ..services.ai import analyze_document
from ..services.extraction import EmptyDocument, extract_text

router = APIRouter(prefix="/api/documents", tags=["documents"])

ALLOWED_SUFFIXES = {".pdf", ".docx", ".doc", ".txt", ".md", ".markdown", ".text"}


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(""),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "document"
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_SUFFIXES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a PDF, DOCX, TXT or Markdown file.",
        )
    contents = await file.read()
    if len(contents) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File is too large. Maximum size is {MAX_UPLOAD_MB} MB.")
    if len(contents) < 20:
        raise HTTPException(status_code=400, detail="The uploaded file appears to be empty.")

    stored_name = f"{uuid.uuid4().hex}{suffix}"
    stored_path = UPLOAD_DIR / stored_name
    stored_path.write_bytes(contents)

    try:
        text, pages = extract_text(stored_path, filename)
    except EmptyDocument as exc:
        stored_path.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except ValueError as exc:
        stored_path.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    clean_title = (title or Path(filename).stem.replace("_", " ").replace("-", " ")).strip()
    analysis = analyze_document(text, clean_title)

    doc = Document(
        user_id=user.id,
        title=clean_title[:255],
        filename=filename[:255],
        stored_path=str(stored_path),
        mime=file.content_type or "application/octet-stream",
        status="ready",
        page_count=pages,
    )
    db.add(doc)
    db.flush()

    order = 0
    for chapter_index, chapter_data in enumerate(analysis["chapters"]):
        chapter = Chapter(
            document_id=doc.id,
            title=chapter_data["title"][:255],
            order_index=chapter_index,
        )
        db.add(chapter)
        db.flush()
        for unit_data in chapter_data["units"]:
            db.add(
                Unit(
                    document_id=doc.id,
                    chapter_id=chapter.id,
                    title=unit_data["title"][:255],
                    intro=unit_data["intro"],
                    content=unit_data["content"],
                    order_index=order,
                    est_minutes=unit_data["est_minutes"],
                    source_ref=unit_data.get("source_ref", ""),
                    key_concepts=unit_data.get("key_concepts", []),
                    images=unit_data.get("images", []),
                    check=None,
                )
            )
            order += 1

    db.add(Activity(user_id=user.id, type="upload", description=f"Added \u201c{doc.title}\u201d", meta={"document_id": doc.id}))
    db.commit()

    units = db.query(Unit).filter(Unit.document_id == doc.id).order_by(Unit.order_index).all()
    return {
        "document": document_summary(doc, units, {}),
        "units": [unit_summary(u, None) for u in units],
        "used_ai": bool(analysis),
    }


@router.get("")
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.created_at.desc()).all()
    unit_rows = (
        db.query(Unit).filter(Unit.document_id.in_([d.id for d in docs])).all() if docs else []
    )
    progress_rows = (
        db.query(Progress).filter(Progress.user_id == user.id).all() if docs else []
    )
    progress_map = {p.unit_id: p for p in progress_rows}
    units_by_doc: dict[int, list[Unit]] = {}
    for unit in unit_rows:
        units_by_doc.setdefault(unit.document_id, []).append(unit)
    return [document_summary(doc, units_by_doc.get(doc.id, []), progress_map) for doc in docs]


@router.get("/{doc_id}")
def get_document(doc_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    units = db.query(Unit).filter(Unit.document_id == doc.id).order_by(Unit.order_index).all()
    progress_rows = db.query(Progress).filter(Progress.user_id == user.id, Progress.document_id == doc.id).all()
    progress_map = {p.unit_id: p for p in progress_rows}
    return {
        "document": document_summary(doc, units, progress_map),
        "chapters": [
            {
                "id": c.id,
                "title": c.title,
                "units": [unit_summary(u, progress_map.get(u.id)) for u in units if u.chapter_id == c.id],
            }
            for c in doc.chapters
        ],
        "units": [unit_summary(u, progress_map.get(u.id)) for u in units],
    }
