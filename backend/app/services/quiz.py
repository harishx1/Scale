"""Answer grading with tolerant normalisation for fill-in-the-blank."""

import re

ARTICLES = {"a", "an", "the"}


def normalize(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^\w\s-]", " ", value)
    value = re.sub(r"\s+", " ", value).strip()
    return value


def _tokens(value: str) -> list[str]:
    return [t for t in normalize(value).split() if t not in ARTICLES]


def is_correct(qtype: str, expected: str, given: str) -> bool:
    if not given or not given.strip():
        return False
    if qtype in ("mcq", "tf"):
        return normalize(given) == normalize(expected)
    alternatives = [alt for alt in expected.split("|") if alt.strip()]
    given_tokens = _tokens(given)
    for alt in alternatives:
        if normalize(given) == normalize(alt):
            return True
        alt_tokens = _tokens(alt)
        if alt_tokens and given_tokens and set(alt_tokens) == set(given_tokens):
            return True
        # Single-word tolerance: accept simple plural endings.
        if len(alt_tokens) == 1 and len(given_tokens) == 1:
            a, g = alt_tokens[0], given_tokens[0]
            if a == g or a + "s" == g or a == g + "s" or a + "es" == g:
                return True
    return False
