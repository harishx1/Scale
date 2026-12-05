from pathlib import Path

import pymupdf
from docx import Document as DocxDocument


class EmptyDocument(Exception):
    pass


def extract_text(path: Path, filename: str) -> tuple[str, int]:
    """Extract readable text and page count from PDF / DOCX / TXT / MD."""
    suffix = Path(filename).suffix.lower()
    if suffix == ".pdf":
        text, pages = _from_pdf(path)
    elif suffix in (".docx", ".doc"):
        text, pages = _from_docx(path)
    elif suffix in (".txt", ".md", ".markdown", ".text"):
        text = path.read_text(errors="ignore")
        pages = 1
    else:
        raise ValueError("Unsupported file type. Please upload a PDF, DOCX, TXT or Markdown file.")

    text = _clean(text)
    if len(text.strip()) < 40:
        raise EmptyDocument(
            "We could not find extractable text in this document. "
            "It may be a scanned PDF. Please upload a text-based document."
        )
    return text, pages


def _from_pdf(path: Path) -> tuple[str, int]:
    try:
        doc = pymupdf.open(path)
    except Exception as exc:  # noqa: BLE001
        raise ValueError("This PDF could not be opened. It may be corrupted.") from exc
    parts = []
    for page in doc:
        text = page.get_text("text")
        if text.strip():
            parts.append(text.strip())
    return "\n\n".join(parts), len(doc)


def _from_docx(path: Path) -> tuple[str, int]:
    try:
        doc = DocxDocument(str(path))
    except Exception as exc:  # noqa: BLE001
        raise ValueError("This DOCX file could not be opened. It may be corrupted.") from exc
    parts = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return "\n\n".join(parts), 1


def _clean(text: str) -> str:
    lines = [ln.rstrip() for ln in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    out: list[str] = []
    blank = 0
    for line in lines:
        if not line.strip():
            blank += 1
            if blank <= 1:
                out.append("")
            continue
        blank = 0
        out.append(line)
    return "\n".join(out).strip()
