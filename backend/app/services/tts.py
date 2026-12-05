"""Server-side Sarvam text-to-speech proxy.

The API key never leaves the backend. Audio is cached on disk so repeated demo
paragraphs are only synthesised once. Any failure returns None and the frontend
falls back to the browser speech engine.
"""

from __future__ import annotations

import base64
import hashlib
import json
import urllib.error
import urllib.request

from ..config import (
    SARVAM_API_KEY,
    SARVAM_TTS_MODEL,
    SARVAM_TTS_SPEAKER,
    TTS_CACHE_DIR,
)

SARVAM_URL = "https://api.sarvam.ai/text-to-speech"
MAX_CHARS = 2400


def available() -> bool:
    return bool(SARVAM_API_KEY)


def synthesize(text: str, pace: float = 1.0) -> bytes | None:
    """Return WAV bytes for the text, or None when synthesis is unavailable."""
    if not SARVAM_API_KEY:
        return None

    clean = " ".join(text.split()).strip()
    if not clean or len(clean) > MAX_CHARS:
        return None

    pace = max(0.5, min(2.0, round(float(pace), 2)))
    cache_key = hashlib.sha256(
        f"{SARVAM_TTS_MODEL}|{SARVAM_TTS_SPEAKER}|{pace}|{clean}".encode()
    ).hexdigest()
    cache_file = TTS_CACHE_DIR / f"{cache_key}.wav"
    if cache_file.exists():
        try:
            return cache_file.read_bytes()
        except OSError:
            pass

    body = {
        "text": clean,
        "language_code": "en-IN",
        "model": SARVAM_TTS_MODEL,
        "speaker": SARVAM_TTS_SPEAKER,
        "pace": pace,
        "output_audio_codec": "wav",
        "enable_preprocessing": True,
    }
    request = urllib.request.Request(
        SARVAM_URL,
        data=json.dumps(body).encode(),
        headers={
            "Content-Type": "application/json",
            "api-subscription-key": SARVAM_API_KEY,
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = json.loads(response.read().decode())
        encoded = (payload.get("audios") or [None])[0]
        if not encoded:
            return None
        audio = base64.b64decode(encoded)
    except (
        urllib.error.URLError,
        urllib.error.HTTPError,
        TimeoutError,
        json.JSONDecodeError,
        ValueError,
        OSError,
    ):
        return None

    if not audio.startswith(b"RIFF"):
        return None
    try:
        cache_file.write_bytes(audio)
    except OSError:
        pass
    return audio
