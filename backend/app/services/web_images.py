"""Fetch topic images from Wikimedia Commons for uploaded material.

The demo content ships with curated images, so this module is only used when a
learner uploads their own document. Results are cached on disk, which keeps
repeated uploads fast and makes the app work offline after the first lookup.
Every record carries author, licence and a source page for attribution.
"""

from __future__ import annotations

import hashlib
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from ..config import STATIC_DIR

CACHE_DIR = STATIC_DIR / "images" / "topics"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
INDEX_FILE = CACHE_DIR / "dynamic-index.json"
USER_AGENT = "ScaleLearningDemo/1.0 (https://example.org/scale; educational hackathon demo)"
API = "https://commons.wikimedia.org/w/api.php"

_BAD_TITLE = re.compile(
    r"(logo|icon|flag|poster|cover|screenshot|map of|world map|biosphere|seawifs|satellite image|diagram of .* language)",
    re.IGNORECASE,
)
_TAG = re.compile(r"<[^>]+>")
_WORD = re.compile(r"[A-Za-z]{4,}")
_STOP = {"with", "from", "that", "this", "their", "into", "about", "using", "make", "made"}


def _strip_html(value: str) -> str:
    text = _TAG.sub(" ", value or "")
    return " ".join(text.split())


def _load_index() -> dict:
    try:
        return json.loads(INDEX_FILE.read_text())
    except (OSError, ValueError):
        return {}


def _save_index(index: dict) -> None:
    try:
        INDEX_FILE.write_text(json.dumps(index, indent=2))
    except OSError:
        pass


def _search(topic: str) -> list[dict]:
    params = {
        "action": "query",
        "generator": "search",
        "gsrsearch": f"{topic} filetype:bitmap",
        "gsrnamespace": "6",
        "gsrlimit": "10",
        "gsrsort": "relevance",
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|mime|size",
        "iiurlwidth": "1200",
        "format": "json",
    }
    request = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=10) as response:
        payload = json.load(response)
    pages = (payload.get("query") or {}).get("pages") or {}
    wanted = {word for word in _WORD.findall(topic.lower()) if word not in _STOP}

    def rank(page: dict) -> tuple[int, int]:
        title = str(page.get("title") or "").lower()
        hits = len(wanted & set(_WORD.findall(title.replace("_", " "))))
        return (-hits, int(page.get("index", 0)))

    return sorted(pages.values(), key=rank)


def _download(url: str, target: Path) -> bool:
    if target.exists():
        return True
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            target.write_bytes(response.read())
        return True
    except (OSError, urllib.error.HTTPError):
        return False


def fetch_for_topic(topic: str, count: int = 2) -> list[dict]:
    """Return up to ``count`` Commons images for a topic, or ``[]`` on failure."""
    key = " ".join(topic.lower().split())[:120]
    if not key:
        return []
    index = _load_index()
    if key in index:
        return index[key][:count]

    found: list[dict] = []
    try:
        pages = _search(topic)
    except (OSError, ValueError, urllib.error.URLError):
        return []

    digest = hashlib.sha1(key.encode()).hexdigest()[:10]
    for page in pages:
        if len(found) >= count:
            break
        title = str(page.get("title") or "")
        info = (page.get("imageinfo") or [{}])[0]
        if not info or info.get("mime") not in {"image/jpeg", "image/png", "image/webp"}:
            continue
        if _BAD_TITLE.search(title):
            continue
        if (info.get("width") or 0) < 400 or (info.get("height") or 0) < 300:
            continue
        url = (info.get("thumburl") or info.get("url") or "").split("?")[0]
        if not url:
            continue
        suffix = Path(urllib.parse.urlparse(url).path).suffix.lower() or ".jpg"
        if suffix not in {".jpg", ".jpeg", ".png", ".webp"}:
            suffix = ".jpg"
        filename = f"dynamic-{digest}-{len(found) + 1}{suffix}"
        target = CACHE_DIR / filename
        if not _download(url, target):
            continue
        metadata = info.get("extmetadata") or {}
        credit = _strip_html((metadata.get("Artist") or {}).get("value", "")) or "Wikimedia Commons"
        if len(credit) > 110:
            credit = credit[:107].rsplit(" ", 1)[0] + "…"
        caption = _strip_html(title.removeprefix("File:")).rsplit(".", 1)[0].replace("_", " ").replace("-", " ")
        caption = " ".join(caption.split())
        caption = caption[:1].upper() + caption[1:] if caption else topic
        found.append(
            {
                "src": f"/static/images/topics/{filename}",
                "alt": f"Image related to {topic}",
                "caption": caption[:160],
                "credit": credit,
                "license": _strip_html((metadata.get("LicenseShortName") or {}).get("value", "")) or "See source",
                "source": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
            }
        )

    if found:
        index[key] = found
        _save_index(index)
    return found
