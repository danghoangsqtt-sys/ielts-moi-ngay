"""Vercel Python Serverless Function: Giọng đọc tiếng Anh Neural HD (Microsoft Edge TTS).

Kế thừa bộ giọng chuẩn bản xứ từ Daily_Intel_English (Anh-Anh, Anh-Mỹ, Anh-Úc).
Trả về audio/mpeg kèm Cache-Control 1 năm để Vercel Edge CDN và trình duyệt lưu đệm,
giúp phát lại gần như tức thì (0ms) và dùng được offline sau lần nghe đầu tiên.
"""

import asyncio
import re
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

import edge_tts

ALLOWED_VOICES = {
    "en-GB-SoniaNeural",
    "en-GB-RyanNeural",
    "en-GB-LibbyNeural",
    "en-US-JennyNeural",
    "en-US-GuyNeural",
    "en-US-AriaNeural",
    "en-AU-NatashaNeural",
    "en-AU-WilliamMultilingualNeural",
}
DEFAULT_VOICE = "en-GB-SoniaNeural"
MAX_TEXT_LEN = 420
MAX_ATTEMPTS = 2
ATTEMPT_TIMEOUT_SEC = 7.0
_CTRL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _clean_text(raw: str) -> str:
    text = _CTRL_RE.sub(" ", str(raw or "")).strip()
    text = re.sub(r"\s+", " ", text)
    return text[:MAX_TEXT_LEN]


async def _synthesize_once(text: str, voice: str) -> bytes:
    comm = edge_tts.Communicate(text, voice)
    chunks = bytearray()
    async for chunk in comm.stream():
        if chunk.get("type") == "audio" and chunk.get("data"):
            chunks.extend(chunk["data"])
    if chunks:
        return bytes(chunks)
    raise RuntimeError("Empty audio stream")


async def _synthesize(text: str, voice: str) -> bytes:
    last_err = None
    for attempt in range(MAX_ATTEMPTS):
        try:
            return await asyncio.wait_for(
                _synthesize_once(text, voice), timeout=ATTEMPT_TIMEOUT_SEC
            )
        except Exception as exc:
            last_err = exc
        if attempt + 1 < MAX_ATTEMPTS:
            await asyncio.sleep(0.35)
    raise RuntimeError(f"TTS synthesis failed: {last_err}")


class handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def _send_json(self, code: int, payload: str):
        body = payload.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        fetch_site = (self.headers.get("Sec-Fetch-Site") or "").strip().lower()
        if fetch_site == "cross-site":
            return self._send_json(403, '{"ok":false,"error":"forbidden_origin"}')

        qs = parse_qs(urlparse(self.path).query)
        text = _clean_text((qs.get("t") or [""])[0])
        voice = (qs.get("v") or [DEFAULT_VOICE])[0].strip()

        if not text:
            return self._send_json(400, '{"ok":false,"error":"missing text"}')
        if voice not in ALLOWED_VOICES:
            voice = DEFAULT_VOICE

        try:
            audio = asyncio.run(_synthesize(text, voice))
        except Exception:
            return self._send_json(503, '{"ok":false,"error":"tts_unavailable"}')

        self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(audio)))
        self.send_header("Cache-Control", "public, s-maxage=31536000, max-age=31536000, immutable")
        self.send_header("X-TTS-Voice", voice)
        self.end_headers()
        self.wfile.write(audio)
