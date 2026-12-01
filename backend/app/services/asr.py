from abc import ABC, abstractmethod
import base64
import logging
import httpx
from app.config import settings

log = logging.getLogger("arthsaathi.asr")


class ASRProvider(ABC):
    @abstractmethod
    async def transcribe(self, audio_bytes: bytes, language: str = "kn") -> str:
        raise NotImplementedError


class MockASRProvider(ASRProvider):
    async def transcribe(self, audio_bytes: bytes, language: str = "kn") -> str:
        # Allow UTF-8 text payload in tests/mocks for deterministic verification
        try:
            decoded = audio_bytes.decode("utf-8").strip()
            if decoded and len(decoded) < 200 and decoded.isprintable():
                return decoded
        except UnicodeDecodeError:
            pass
        if language == "kn":
            return "Petrol ge nooru ippathu rupayi kharchu aayitu"
        return "Swiggy payout 950 bandide"


class BhashiniASRProvider(ASRProvider):
    """Bhashini ULCA ASR pipeline adapter (requires BHASHINI_API_KEY)."""

    async def transcribe(self, audio_bytes: bytes, language: str = "kn") -> str:
        if not settings.bhashini_api_key:
            return await MockASRProvider().transcribe(audio_bytes, language)
        b64 = base64.b64encode(audio_bytes).decode("ascii")
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://dhruva-api.bhashini.gov.in/services/inference/pipeline",
                headers={"Authorization": settings.bhashini_api_key},
                json={
                    "pipelineTasks": [
                        {
                            "taskType": "asr",
                            "config": {"language": {"sourceLanguage": language}},
                        }
                    ],
                    "inputData": {"audio": [{"audioContent": b64}]},
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["pipelineResponse"][0]["output"][0]["source"]


class SarvamASRProvider(ASRProvider):
    """Sarvam AI Saarika ASR adapter (requires SARVAM_API_KEY)."""

    async def transcribe(self, audio_bytes: bytes, language: str = "kn") -> str:
        if not settings.sarvam_api_key:
            return await MockASRProvider().transcribe(audio_bytes, language)
        lang_code = "kn-IN" if language == "kn" else "en-IN"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.sarvam.ai/speech-to-text",
                headers={"api-subscription-key": settings.sarvam_api_key},
                data={"language_code": lang_code, "model": "saarika:v2"},
                files={"file": ("audio.m4a", audio_bytes, "audio/m4a")},
            )
            resp.raise_for_status()
            return resp.json().get("transcript", "")


class GeminiASRProvider(ASRProvider):
    """Speech-to-text using Gemini multimodal audio understanding (requires GEMINI_API_KEY)."""

    def __init__(self, mime_type: str = "audio/mp4") -> None:
        self.mime_type = mime_type

    async def _call_gemini(self, model: str, payload: dict) -> dict:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload, headers={"x-goog-api-key": settings.clean_gemini_api_key})
            if resp.status_code >= 400:
                log.warning("Gemini ASR %s returned %s: %s", model, resp.status_code, resp.text[:300])
            resp.raise_for_status()
            return resp.json()

    async def transcribe(self, audio_bytes: bytes, language: str = "kn") -> str:
        if not settings.clean_gemini_api_key:
            return await MockASRProvider().transcribe(audio_bytes, language)
        lang_hint = "Kannada, Kanglish (Kannada written in Latin script) or English" if language == "kn" else "English or Kanglish"
        prompt = (
            f"Transcribe this short voice note spoken in {lang_hint}. "
            "Write Kannada words in Latin script (Kanglish) and numbers as digits when spoken as numbers. "
            "Return ONLY the transcript text, nothing else. If there is no speech, return an empty string."
        )
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": self.mime_type, "data": base64.b64encode(audio_bytes).decode("ascii")}},
                    ],
                }
            ],
            "generationConfig": {"temperature": 0.0},
        }
        try:
            data = await self._call_gemini(settings.gemini_model, payload)
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code in (400, 404) and settings.gemini_model != "gemini-2.0-flash":
                data = await self._call_gemini("gemini-2.0-flash", payload)
            else:
                raise
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts).strip()


def get_asr_provider(mime_type: str | None = None) -> ASRProvider:
    if settings.use_mocks or settings.asr_provider == "mock":
        return MockASRProvider()
    if settings.asr_provider == "gemini":
        return GeminiASRProvider(mime_type or "audio/mp4")
    if settings.asr_provider == "sarvam":
        return SarvamASRProvider()
    if settings.asr_provider == "bhashini":
        return BhashiniASRProvider()
    return MockASRProvider()
