"""AI service: Google Gemini when a key is configured, deterministic heuristic
engine otherwise. Every public function is guaranteed to return usable,
validated data so the demo never depends on an external API."""

from __future__ import annotations

import json
import logging
import math
import re
import urllib.error
import urllib.request

from ..config import GEMINI_API_KEY, GEMINI_MODEL
from .images import images_for

logger = logging.getLogger("scale.ai")

PROFILE_STYLE = {
    "adhd": "Use short, clearly separated sections. Lead with the most important idea. Keep it energetic but free of clutter.",
    "dyslexia": "Use short sentences, familiar words and generous paragraph breaks. Keep technical terms but explain them plainly.",
    "autism": "Use literal, explicit language. Avoid metaphors, idioms and ambiguity. Use clear numbered sequences where relevant.",
}

STOPWORDS = set(
    """a an the and or but if then than that this these those of in on at to for from with by as is are was were be been
    being it its into over under about above below up down out off again further once here there all any both each few more
    most other some such no nor not only own same so too very can will just should now i you he she we they them his her
    their our your my me us what which who whom when where why how does do did doing have has had having also within
    could would may might must shall""".split()
)


# --------------------------------------------------------------------------
# Gemini transport
# --------------------------------------------------------------------------

def has_ai() -> bool:
    return bool(GEMINI_API_KEY)


def _call_gemini(prompt: str, json_mode: bool, timeout: int = 45) -> str | None:
    if not GEMINI_API_KEY:
        return None
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent"
    )
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 8192},
    }
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"
    data = json.dumps(body).encode()
    request = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            payload = json.loads(response.read().decode())
        candidates = payload.get("candidates") or []
        if not candidates:
            logger.warning("Gemini returned no candidates (model=%s)", GEMINI_MODEL)
            return None
        candidate = candidates[0]
        finish = candidate.get("finishReason")
        parts = candidate.get("content", {}).get("parts", [])
        text = "".join(p.get("text", "") for p in parts).strip()
        if not text:
            logger.warning("Gemini returned empty text (model=%s, finish=%s)", GEMINI_MODEL, finish)
            return None
        if finish == "MAX_TOKENS":
            logger.warning("Gemini output hit the token limit (model=%s)", GEMINI_MODEL)
        return text
    except urllib.error.HTTPError as error:
        logger.warning("Gemini HTTP %s (model=%s)", error.code, GEMINI_MODEL)
        return None
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, KeyError, OSError) as error:
        logger.warning("Gemini request failed: %s", type(error).__name__)
        return None


def _gemini_json(prompt: str, attempts: int = 2) -> dict | list | None:
    for attempt in range(1, attempts + 1):
        raw = _call_gemini(prompt, json_mode=True)
        if not raw:
            continue
        try:
            raw = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            return json.loads(raw)
        except json.JSONDecodeError:
            logger.warning("Gemini JSON parse failed (attempt %s/%s)", attempt, attempts)
    return None


# --------------------------------------------------------------------------
# Document analysis
# --------------------------------------------------------------------------

def analyze_document(text: str, title: str) -> dict:
    """Return {"chapters": [{title, units: [...]}]} with validated units."""
    if has_ai():
        prompt = f"""You are an educational content designer. Analyse the educational document text below.
Return STRICT JSON only, no commentary, matching this shape:
{{"chapters":[{{"title":str,"units":[{{"title":str,"intro":str,"content":str,"est_minutes":int,"source_ref":str,"key_concepts":[str]}}]}}]}}

Rules:
- Preserve ALL important academic concepts, definitions, facts and formulas. Never invent content.
- Divide by conceptual meaning into 4-10 learning units. Each unit: a short intro, then structured content.
- The unit "content" must be markdown with "## " subheadings, short paragraphs, "- " bullets and "> " for definitions.
- est_minutes is a realistic integer for reading and practice (2-15).

Document title: {title}
DOCUMENT TEXT:
{text[:12000]}"""
        data = _gemini_json(prompt)
        parsed = _validate_analysis(data)
        if parsed:
            _attach_images(parsed, title)
            return parsed
        logger.warning("Gemini analysis unusable; using heuristic breakdown")

    parsed = heuristic_breakdown(text, title)
    _attach_images(parsed, title)
    return parsed


def _validate_analysis(data) -> dict | None:
    if not isinstance(data, dict) or not isinstance(data.get("chapters"), list):
        return None
    chapters = []
    for chapter in data["chapters"]:
        if not isinstance(chapter, dict):
            continue
        units = []
        for unit in chapter.get("units", []):
            if not isinstance(unit, dict):
                continue
            title = str(unit.get("title", "")).strip()
            content = str(unit.get("content", "")).strip()
            if not title or len(content) < 80:
                continue
            concepts = unit.get("key_concepts") or []
            units.append(
                {
                    "title": title[:200],
                    "intro": str(unit.get("intro", "")).strip()[:400],
                    "content": content[:20000],
                    "est_minutes": max(2, min(30, int(unit.get("est_minutes", 5) or 5))),
                    "source_ref": str(unit.get("source_ref", "")).strip()[:100],
                    "key_concepts": [str(c)[:80] for c in concepts if str(c).strip()][:6],
                }
            )
        if units:
            chapters.append({"title": str(chapter.get("title", "Content")).strip()[:200] or "Content", "units": units})
    if not chapters or not any(c["units"] for c in chapters):
        return None
    return {"chapters": chapters}


def _attach_images(analysis: dict, document_title: str = "") -> None:
    """Attach curated images where known, otherwise two Commons images for the document topic.

    The document-level lookup runs at most once per upload and is cached on disk,
    so large documents stay fast and do not hammer the Commons API.
    """
    fallback = images_for(document_title, allow_web=True)[:2] if document_title else []
    for chapter in analysis["chapters"]:
        for unit in chapter["units"]:
            unit["images"] = images_for(unit["title"])[:2] or fallback


HEADING_RE = re.compile(r"^(chapter|unit|section|part|lesson)\s+\d+", re.IGNORECASE)
NUMBERED_RE = re.compile(r"^\d+[.)]\s+[A-Z]")


def _looks_like_heading(line: str) -> bool:
    line = line.strip()
    if not (3 <= len(line) <= 88):
        return False
    if line.endswith((".", ",", ";", ":", "?", "!")):
        return False
    if HEADING_RE.match(line) or NUMBERED_RE.match(line):
        return True
    if "," in line:
        return False
    letters = [c for c in line if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.55:
        return True
    words = line.split()
    # Short, punctuation-free lines are headings in educational documents even
    # when they use sentence case ("Why it matters", "The stomach").
    return 1 <= len(words) <= 9 and line[0].isupper()


def heuristic_breakdown(text: str, title: str) -> dict:
    """Structure the document using headings and paragraph grouping."""
    blocks = [b.strip() for b in re.split(r"\n\s*\n", text) if b.strip()]
    sections: list[tuple[str | None, list[str]]] = []
    current_title: str | None = None
    current: list[str] = []
    for block in blocks:
        first_line = block.split("\n")[0].strip()
        if _looks_like_heading(first_line) and len(block) < 140:
            if current:
                sections.append((current_title, current))
            current_title, current = first_line, []
        else:
            current.append(block)
    if current:
        sections.append((current_title, current))
    if not any(t for t, _ in sections):
        sections = []

    # If the document has no headings, chunk consecutive paragraphs.
    if not sections:
        paragraphs = [p for b in blocks for p in [b] if p]
        chunk: list[str] = []
        char_count = 0
        for para in paragraphs:
            chunk.append(para)
            char_count += len(para)
            if char_count > 900 and len(chunk) >= 3:
                sections.append((None, chunk))
                chunk, char_count = [], 0
        if chunk:
            sections.append((None, chunk))

    if not sections:
        sections = [(None, [text])]

    units = []
    for index, (section_title, paras) in enumerate(sections):
        body = "\n\n".join(paras).strip()
        if len(body) < 80:
            continue
        words = re.findall(r"\w+", body)
        first_sentence = _first_sentence(body)
        concepts = _key_concepts(body)
        heading = section_title or _guess_title(first_sentence, index)
        units.append(
            {
                "title": heading[:200],
                "intro": first_sentence[:400],
                "content": _markdownify(body),
                "est_minutes": max(2, min(20, math.ceil(len(words) / 170) + 2)),
                "source_ref": f"Section {index + 1}",
                "key_concepts": concepts,
            }
        )
    if not units:
        units.append(
            {
                "title": title[:200],
                "intro": _first_sentence(text)[:400],
                "content": _markdownify(text[:12000]),
                "est_minutes": max(3, math.ceil(len(re.findall(r"\w+", text)) / 170)),
                "source_ref": "Document",
                "key_concepts": _key_concepts(text),
            }
        )
    return {"chapters": [{"title": title, "units": units}]}


def _markdownify(text: str) -> str:
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    out = []
    for para in paragraphs:
        flat = " ".join(para.split())
        if _looks_like_heading(flat) and len(flat) < 90:
            out.append(f"## {flat}")
        else:
            out.append(flat)
    return "\n\n".join(out) or text


def _guess_title(first_sentence: str, index: int) -> str:
    words = [w for w in re.findall(r"[A-Za-z][A-Za-z'-]+", first_sentence) if w.lower() not in STOPWORDS]
    phrase = " ".join(words[:6])
    return phrase[:80] if phrase else f"Learning unit {index + 1}"


def _first_sentence(text: str) -> str:
    flat = " ".join(text.split())
    match = re.search(r"(.+?[.!?])(?:\s|$)", flat)
    return (match.group(1) if match else flat[:220]).strip()


def _key_concepts(text: str, limit: int = 5) -> list[str]:
    words = re.findall(r"[A-Za-z][A-Za-z'-]{3,}", text)
    counts: dict[str, int] = {}
    for w in words:
        low = w.lower()
        if low in STOPWORDS:
            continue
        counts[w if w[0].isupper() else low] = counts.get(w if w[0].isupper() else low, 0) + 1
    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], -len(kv[0])))
    return [w for w, _ in ranked[:limit]]


# --------------------------------------------------------------------------
# Quiz generation
# --------------------------------------------------------------------------

def generate_questions(unit_title: str, unit_content: str, difficulty: str, count: int, types: list[str]) -> list[dict]:
    """Return validated questions. Gemini first, heuristic fallback."""
    if has_ai():
        prompt = f"""Create a quiz grounded ONLY in the source text below. Return STRICT JSON:
{{"questions":[{{"type":"mcq|tf|fill","prompt":str,"options":[str],"answer":str,"explanation":str,"concept":str}}]}}
Rules:
- MCQ: exactly 4 options, "answer" equals one option verbatim.
- TF: options ["True","False"], answer "True" or "False".
- Fill: options [], answer is the exact missing word or short phrase; may include alternatives separated by "|".
- Difficulty: {difficulty}. Question types allowed: {", ".join(types)}. Exactly {count} questions.
- Test understanding, not sentence recall. Explanation cites the source reasoning. concept <= 6 words.

Unit: {unit_title}
SOURCE:
{unit_content[:8000]}"""
        data = _gemini_json(prompt)
        questions = _validate_questions(data, types) if data else []
        if len(questions) >= min(3, count):
            return questions[:count]
        logger.warning("Gemini quiz unusable; using heuristic questions")

    return heuristic_questions(unit_title, unit_content, difficulty, count, types)


def _validate_questions(data, types: list[str]) -> list[dict]:
    items = data.get("questions") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return []
    questions = []
    for item in items:
        if not isinstance(item, dict):
            continue
        qtype = item.get("type")
        prompt = str(item.get("prompt", "")).strip()
        answer = str(item.get("answer", "")).strip()
        options = [str(o).strip() for o in item.get("options", []) if str(o).strip()]
        if qtype not in ("mcq", "tf", "fill") or qtype not in types or not prompt or not answer:
            continue
        if qtype == "mcq" and (len(options) != 4 or answer not in options):
            continue
        if qtype == "tf":
            options = ["True", "False"]
            if answer not in options:
                continue
        questions.append(
            {
                "type": qtype,
                "prompt": prompt[:600],
                "options": options,
                "answer": answer[:400],
                "explanation": str(item.get("explanation", "")).strip()[:800],
                "concept": str(item.get("concept", "")).strip()[:80],
            }
        )
    return questions


def heuristic_questions(unit_title: str, unit_content: str, difficulty: str, count: int, types: list[str]) -> list[dict]:
    plain = re.sub(r"[#>*`!\[\]()|-]", " ", unit_content)
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", " ".join(plain.split())) if 45 <= len(s.strip()) <= 260]
    if not sentences:
        sentences = [" ".join(plain.split())[:220]] or [unit_title]
    types = types or ["mcq", "tf", "fill"]
    questions: list[dict] = []
    used: set[int] = set()

    def next_sentence() -> tuple[int, str]:
        for i, s in enumerate(sentences):
            if i not in used:
                used.add(i)
                return i, s
        i = len(questions) % len(sentences)
        return i, sentences[i]

    # Build a pool of candidate definitions/terms for distractors.
    terms = _key_concepts(" ".join(sentences), 8)

    while len(questions) < count:
        qtype = types[len(questions) % len(types)]
        index, sentence = next_sentence()
        if qtype == "fill":
            words = [w for w in re.findall(r"[A-Za-z][A-Za-z-]{4,}", sentence) if w.lower() not in STOPWORDS]
            if not words:
                qtype = "tf"
            else:
                term = max(words, key=len)
                blanked = re.sub(rf"\b{re.escape(term)}\b", "_____", sentence, count=1)
                if blanked == sentence:
                    qtype = "tf"
                else:
                    questions.append(
                        {
                            "type": "fill",
                            "prompt": f"Complete the statement: {blanked}",
                            "options": [],
                            "answer": term,
                            "explanation": f"The source says: {sentence}",
                            "concept": term.lower(),
                        }
                    )
                    continue
        if qtype == "tf":
            # Alternate true statements with a deliberately altered one.
            if len(questions) % 2 == 0 or not terms:
                questions.append(
                    {
                        "type": "tf",
                        "prompt": sentence,
                        "options": ["True", "False"],
                        "answer": "True",
                        "explanation": f"This statement matches the source: {sentence}",
                        "concept": (terms[0].lower() if terms else unit_title.lower()),
                    }
                )
            else:
                term = max(re.findall(r"[A-Za-z][A-Za-z-]{4,}", sentence), key=len, default="")
                wrong = next((t for t in terms if t.lower() != term.lower()), "the opposite process")
                altered = re.sub(rf"\b{re.escape(term)}\b", wrong, sentence, count=1) if term else sentence + " This is false."
                questions.append(
                    {
                        "type": "tf",
                        "prompt": altered,
                        "options": ["True", "False"],
                        "answer": "False",
                        "explanation": f"The source actually says: {sentence}",
                        "concept": wrong.lower(),
                    }
                )
            continue
        # MCQ built from a definition-style sentence, with sentence-level distractors.
        correct = sentence
        distractors = [s for i, s in enumerate(sentences) if i != index][:3]
        if len(distractors) < 3:
            distractors += [
                "This statement is not supported by the unit.",
                "This describes an unrelated process.",
                "None of these statements is correct.",
            ]
        options = [correct] + distractors[:3]
        questions.append(
            {
                "type": "mcq",
                "prompt": f"Which statement is supported by the unit \u201c{unit_title}\u201d?",
                "options": options,
                "answer": correct,
                "explanation": "Only this statement appears in the source material.",
                "concept": (terms[len(questions) % len(terms)].lower() if terms else unit_title.lower()),
            }
        )
    return questions[:count]


# --------------------------------------------------------------------------
# Simplification / explanations
# --------------------------------------------------------------------------

JARGON = {
    "approximately": "about",
    "utilise": "use",
    "utilize": "use",
    "commence": "start",
    "terminate": "end",
    "sufficient": "enough",
    "numerous": "many",
    "facilitate": "help",
    "subsequently": "then",
    "prior to": "before",
    "in order to": "to",
    "due to the fact that": "because",
}


def simplify_text(text: str, action: str, profile: str = "dyslexia") -> str:
    clean = re.sub(r"[#>*`]|!\[[^\]]*\]\([^)]*\)", "", text)
    clean = " ".join(clean.split())
    if has_ai():
        instruction = {
            "simplify": "Rewrite this in simpler language while preserving every academic fact and term.",
            "explain": "Explain this clearly and patiently, preserving academic accuracy.",
            "summary": "Summarise the key points without dropping essential concepts.",
            "example": "Give one concrete, accurate example that helps explain this.",
            "term": "Explain the difficult term or passage in plain language.",
        }[action]
        prompt = f"""{instruction}
Student profile: {profile}. {PROFILE_STYLE.get(profile, '')}
Keep technical terms but explain them. Do not invent facts. Plain text with short paragraphs.

TEXT:
{clean[:6000]}"""
        result = _call_gemini(prompt, json_mode=False, timeout=40)
        if result:
            return result.strip()

    return _heuristic_simplify(clean, action)


def _heuristic_simplify(text: str, action: str) -> str:
    for word, simple in JARGON.items():
        text = re.sub(rf"\b{re.escape(word)}\b", simple, text, flags=re.IGNORECASE)
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
    short = []
    for sentence in sentences:
        if len(sentence.split()) > 26:
            parts = re.split(r",\s*|;\s*", sentence)
            short.extend(p.strip().capitalize() + "." for p in parts if len(p.split()) > 3)
        else:
            short.append(sentence)
    simplified = " ".join(short)

    if action == "summary":
        keep = [s for s in sentences if len(s.split()) >= 6][:4]
        return "Key points:\n\n" + "\n".join(f"- {s}" for s in keep)
    if action == "example":
        first = short[0] if short else text[:200]
        return f"For example:\n\n{first}\n\nIn practice, this means the idea can be observed directly in the process described above."
    if action == "term":
        return f"In simpler words:\n\n{simplified}"
    if action == "explain":
        return f"Here is a clear explanation:\n\n{simplified}"
    return simplified


# --------------------------------------------------------------------------
# Contextual assistant
# --------------------------------------------------------------------------

def assistant_reply(question: str, unit_title: str, unit_content: str, profile: str, history: list[dict]) -> str:
    if has_ai():
        history_text = "\n".join(f"{m.get('role')}: {m.get('content')}" for m in history[-6:])
        prompt = f"""You are Scale's learning assistant. Answer ONLY from the source unit below.
If the answer is not in the source, say clearly that it is not covered in this material and suggest what is covered.
Be patient, clear and encouraging. Student profile: {profile}. {PROFILE_STYLE.get(profile, '')}
Keep answers under 180 words. Refer to the source section where possible. Do not invent facts.

UNIT: {unit_title}
SOURCE:
{unit_content[:7000]}

CONVERSATION:
{history_text}
STUDENT: {question}"""
        result = _call_gemini(prompt, json_mode=False, timeout=40)
        if result:
            return result.strip()

    return _heuristic_answer(question, unit_title, unit_content)


def _clean_unit(unit_content: str) -> str:
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", unit_content)
    text = re.sub(r"[#>*`]", " ", text)
    return " ".join(text.split())


def _unit_sections(unit_content: str) -> list[tuple[str | None, str]]:
    """Return (heading, body) pairs from simple lesson markdown."""
    sections: list[tuple[str | None, str]] = []
    heading: str | None = None
    body: list[str] = []
    for raw in unit_content.splitlines():
        line = raw.strip()
        if contact_heading := re.match(r"^#{2,3}\s+(.+)$", line):
            if heading or any(part.strip() for part in body):
                sections.append((heading, _clean_unit("\n".join(body)).strip()))
            heading = contact_heading.group(1).strip()
            body = []
        elif line:
            body.append(line)
    if heading or any(part.strip() for part in body):
        sections.append((heading, _clean_unit("\n".join(body)).strip()))
    return [(h, b) for h, b in sections if b]


def _unit_definitions(unit_content: str) -> list[tuple[str, str]]:
    definitions: list[tuple[str, str]] = []
    for raw in unit_content.splitlines():
        line = raw.strip().lstrip(">").strip()
        line = line.replace("**", "").strip()
        match = re.match(r"^([A-Z][A-Za-z0-9 /'\-]{2,60}):\s*(.+)$", line)
        if match:
            definitions.append((match.group(1).strip(), match.group(2).strip()))
    return definitions


def _unit_summary(unit_content: str) -> str:
    sections = _unit_sections(unit_content)
    definitions = _unit_definitions(unit_content)
    lines: list[str] = []
    for heading, body in sections[:6]:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", body) if len(s.split()) >= 4]
        if not sentences:
            continue
        takeaway = sentences[0]
        if heading:
            lines.append(f"- {heading}: {takeaway}")
        else:
            lines.append(f"- {takeaway}")
    if definitions:
        lines.append("")
        lines.append("Key terms:")
        for term, definition in definitions[:4]:
            lines.append(f"- {term}: {definition}")
    if not lines:
        flat = _clean_unit(unit_content)
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", flat) if s.strip()][:3]
        lines = [f"- {sentence}" for sentence in sentences]
    return "Key points from this unit:\n\n" + "\n".join(lines)


def _heuristic_answer(question: str, unit_title: str, unit_content: str) -> str:
    plain = _clean_unit(unit_content)
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", plain) if s.strip()]
    lower = question.lower()

    meta_simplify = any(k in lower for k in ("simpler", "simplify", "plain language", "easy words", "in simple"))
    meta_summary = any(k in lower for k in ("summar", "key points", "main idea"))
    meta_example = "example" in lower
    meta_steps = "step by step" in lower or "step-by-step" in lower or "in order" in lower
    meta_term = "term" in lower or "mean" in lower or "definition" in lower

    headers = re.findall(r"^#{2,3}\s+(.+)$", unit_content, flags=re.MULTILINE)
    definitions = _unit_definitions(unit_content)

    if meta_simplify or meta_summary:
        if meta_summary:
            return _unit_summary(unit_content)
        digest = _unit_summary(unit_content).replace("Key points from this unit:", "In simpler words, this unit covers:")
        return digest + "\n\nThis is drawn directly from your learning material."

    if meta_example:
        example = next(
            (
                sentence
                for sentence in sentences
                if re.search(r"for example|such as|e\.g\.|for instance", sentence, flags=re.IGNORECASE)
            ),
            sentences[0] if sentences else "",
        )
        if not example:
            return f"This unit, \u201c{unit_title}\u201d, does not contain a worked example."
        return (
            "One concrete example from this unit:\n\n"
            f"{example}\n\n"
            "The example shows how the process described in the unit works in practice."
        )

    if meta_steps:
        if headers:
            steps = "\n".join(f"{index + 1}. {heading}" for index, heading in enumerate(headers[:6]))
            return f"The unit follows this sequence:\n\n{steps}\n\nRead them in this order from top to bottom."
        picks = [s for s in sentences if len(s.split()) >= 5][:5]
        steps = "\n".join(f"{index + 1}. {sentence}" for index, sentence in enumerate(picks))
        return f"Here is the explanation, step by step:\n\n{steps}" if steps else "This unit does not describe a sequence of steps."

    if meta_term:
        quoted = re.search(r"[\u201c\"']([^\u201d\"']{2,40})[\u201d\"']", question)
        wanted = quoted.group(1).strip().lower() if quoted else None
        if wanted:
            match = next(
                ((term, definition) for term, definition in definitions if wanted in term.lower()),
                None,
            )
            if match:
                return f"{match[0]}: {match[1]}"
            sentence = next((s for s in sentences if wanted in s.lower()), None)
            if sentence:
                return f"From this unit:\n\n{sentence}"
            return f"\u201c{quoted.group(1)}\u201d does not appear as a defined term in this unit."
        if definitions:
            lines = "\n".join(f"- {term}: {definition}" for term, definition in definitions[:5])
            return f"Key terms in \u201c{unit_title}\u201d:\n\n{lines}"

    keywords = {w.lower() for w in re.findall(r"[A-Za-z]{4,}", question) if w.lower() not in STOPWORDS}
    scored = []
    for sentence in sentences:
        words = {w.lower() for w in re.findall(r"[A-Za-z]{4,}", sentence)}
        overlap = len(keywords & words)
        if overlap:
            scored.append((overlap, sentence))
    scored.sort(key=lambda item: -item[0])
    if not scored:
        return (
            f"I could not find an answer to that in \u201c{unit_title}\u201d. "
            "Try asking about a concept from this unit, or open a different unit and ask again."
        )
    picks = [s for _, s in scored[:3]]
    return "Based on this unit:\n\n" + "\n\n".join(picks) + "\n\nThis is drawn directly from your learning material."
