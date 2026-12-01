from abc import ABC, abstractmethod
import base64
import httpx
from app.config import settings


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


def get_asr_provider() -> ASRProvider:
    if settings.use_mocks or settings.asr_provider == "mock":
        return MockASRProvider()
    if settings.asr_provider == "sarvam":
        return SarvamASRProvider()
    if settings.asr_provider == "bhashini":
        return BhashiniASRProvider()
    return MockASRProvider()
