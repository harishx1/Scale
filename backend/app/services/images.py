"""Image selection for learning units.

Demo content uses curated, locally cached Wikimedia Commons images. For
uploaded material we search Commons at upload time and cache the result. When
the network is unavailable, no broken image is shown.
"""

from __future__ import annotations

from .topic_images import images_for_topic
from .web_images import fetch_for_topic


def images_for(text: str, allow_web: bool = False) -> list[dict]:
    known = images_for_topic(text)
    if known:
        return known[:2]
    if not allow_web:
        return []
    words = text.split()
    candidates = [" ".join(words[:10]), " ".join(words[:4])]
    for candidate in dict.fromkeys(c for c in candidates if c.strip()):
        found = fetch_for_topic(candidate, 2)
        if len(found) >= 2:
            return found
        if found:
            return found
    return []
