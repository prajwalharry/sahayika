"""
Shared service orchestration layer for Sahayika.

Combines parsing, plausibility validation, danger-sign evaluation, persistence,
and optional external API key status checks (cleanly reporting "key not set"
when optional keys are absent).
"""

from __future__ import annotations

import base64
import json
import os
import struct
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from app.parser import parse_visit_transcript
from app.rules import (
    build_readback_text,
    evaluate_danger_signs,
    get_clinical_thresholds,
    validate_plausibility,
)
from app.storage import (
    audit_visit,
    complete_followup,
    create_beneficiary,
    export_visits_csv,
    get_pilot_metrics,
    init_db,
    list_beneficiaries,
    list_visits,
    save_visit,
)

GEMINI_TTS_MODEL = "gemini-3.8-flash-lite-tts"
ALLOWED_TTS_VOICES = ("Kore", "Zephyr", "Puck", "Charon", "Fenrir")
GNANI_TTS_ENDPOINT = "https://api.vachana.ai/api/v1/tts/inference"
GNANI_STT_ENDPOINT = "https://api.vachana.ai/stt/v3"
GNANI_TTS_MODEL_PRIMARY = "timbre-v3.0"
GNANI_TTS_MODEL_FALLBACK = "timbre-v2.5"
GNANI_STT_MODEL = "prisma-v3.0"
GNANI_VOICES = ("Shivani", "Lakshmi", "Kalpana", "Shruthi", "Sneha", "Manjunath")
GNANI_V25_VOICE_MAP = {
    "Shivani": "Nalini",
    "Lakshmi": "Kaveri",
    "Kalpana": "Asmita",
    "Shruthi": "Suhana",
    "Sneha": "Poorvi",
    "Manjunath": "Deepak",
}


class GnaniApiError(RuntimeError):
    """Structured error raised when Gnani AI Vachana returns an upstream failure."""

    def __init__(self, code: str, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.code = code
        self.status_code = status_code


def load_local_env(env_path: Optional[Path] = None) -> None:
    """Load local .env into os.environ without overwriting existing environment variables."""
    target = env_path or (Path(__file__).resolve().parent.parent / ".env")
    if not target.is_file():
        return
    try:
        for raw_line in target.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key:
                os.environ.setdefault(key, val)
    except OSError:
        return


def normalize_wav_header_sizes(raw: bytes) -> bytes:
    """Fix 0xFFFFFFFF streaming WAV RIFF and data chunk sizes once buffered."""
    if len(raw) < 44 or raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
        return raw

    out = bytearray(raw)
    riff_size = struct.unpack_from("<I", out, 4)[0]
    if riff_size in (0, 0xFFFFFFFF):
        struct.pack_into("<I", out, 4, (len(out) - 8) & 0xFFFFFFFF)

    offset = 12
    while offset + 8 <= len(out):
        chunk_id = bytes(out[offset : offset + 4])
        chunk_size = struct.unpack_from("<I", out, offset + 4)[0]
        if chunk_id == b"data":
            if chunk_size in (0, 0xFFFFFFFF):
                struct.pack_into("<I", out, offset + 4, (len(out) - (offset + 8)) & 0xFFFFFFFF)
            break
        if chunk_size == 0xFFFFFFFF or offset + 8 + chunk_size > len(out):
            break
        offset += 8 + chunk_size + (chunk_size % 2)

    return bytes(out)


def _classify_gnani_http_error(status_code: int, err_body: str) -> GnaniApiError:
    message = err_body.strip()[:240]
    code = "GNANI_UPSTREAM_ERROR"
    try:
        parsed = json.loads(err_body)
        detail = parsed.get("detail")
        if isinstance(detail, str):
            message = detail
        elif isinstance(detail, dict):
            message = str(detail.get("message") or message)
            code = str(detail.get("error_code") or code)
        elif isinstance(parsed.get("error"), dict) and parsed["error"].get("message"):
            message = str(parsed["error"]["message"])
            code = str(parsed["error"].get("type") or code)
        elif parsed.get("message"):
            message = str(parsed["message"])
    except Exception:
        pass

    if status_code in (401, 403):
        return GnaniApiError(
            "GNANI_UNAUTHORIZED",
            message or "Invalid or unauthorized GNANI_API_KEY.",
            status_code,
        )
    if status_code == 429:
        return GnaniApiError(
            "RATE_LIMITED",
            message or "Gnani AI rate limit reached. Please wait a moment and try again.",
            429,
        )
    return GnaniApiError(code, message or f"Gnani AI request failed ({status_code}).", status_code)


def get_gnani_api_key() -> str:
    """Resolve Gnani AI Vachana API key from server environment variables."""
    candidates = [
        os.environ.get("GNANI_API_KEY", ""),
        os.environ.get("VACHANA_API_KEY", ""),
        os.environ.get("SPEECH_API_KEY", "")
        if os.environ.get("SPEECH_API_KEY", "").strip().startswith("vach_")
        else "",
    ]
    for raw in candidates:
        trimmed = (raw or "").strip()
        if trimmed and trimmed != "MY_GNANI_API_KEY":
            return trimmed
    return ""


def get_system_settings() -> Dict[str, Any]:
    """Return safe configuration state and optional API key availability."""
    gnani_key = get_gnani_api_key()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    speech_key = os.environ.get("SPEECH_API_KEY", "").strip()
    gnani_ready = bool(gnani_key)
    gemini_ready = bool(gemini_key and gemini_key != "MY_GEMINI_API_KEY")
    speech_ready = bool(speech_key and speech_key != "MY_SPEECH_API_KEY")
    active_provider = (
        "gnani-vachana" if gnani_ready else ("gemini-tts" if gemini_ready else "none")
    )

    return {
        "default_language": os.environ.get("DEFAULT_LANGUAGE", "en-IN"),
        "thresholds": get_clinical_thresholds(),
        "voice_tts": {
            "provider": active_provider,
            "model": GNANI_TTS_MODEL_PRIMARY if gnani_ready else GEMINI_TTS_MODEL,
            "stt_model": GNANI_STT_MODEL,
            "available": gnani_ready or gemini_ready,
            "status": "configured" if (gnani_ready or gemini_ready) else "key not set",
            "default_voice": "Shivani" if gnani_ready else "Kore",
            "voices": list(GNANI_VOICES) if gnani_ready else list(ALLOWED_TTS_VOICES),
            "gnani": {
                "available": gnani_ready,
                "provider": "gnani-vachana",
                "tts_model": GNANI_TTS_MODEL_PRIMARY,
                "stt_model": GNANI_STT_MODEL,
                "status": "configured" if gnani_ready else "key not set",
                "default_voice": "Shivani",
                "voices": list(GNANI_VOICES),
            },
            "engine_label": (
                "Gnani AI Vachana (Prisma v3.0 + Timbre v3.0)"
                if gnani_ready
                else (
                    "Gemini 3.8 Natural Human Voice (Active)"
                    if gemini_ready
                    else "key not set"
                )
            ),
        },
        "optional_ai": {
            "feature_name": "Gnani AI Vachana Voice Models (Prisma v3.0 / Timbre v3.0) & Gemini",
            "gnani_api_key_status": "configured" if gnani_ready else "key not set",
            "gemini_api_key_status": "configured" if gemini_ready else "key not set",
            "speech_api_key_status": "configured" if speech_ready else "key not set",
            "active_engine": (
                "Gnani Vachana Voice + Local Safety Rules"
                if gnani_ready
                else (
                    "Gemini 3.8 Natural Voice + Local Safety Rules"
                    if gemini_ready
                    else "Built-in Local Multilingual Parser (Zero-Key)"
                )
            ),
            "message": (
                "Gnani AI Vachana voice models are active across Kannada, Hindi, and English."
                if gnani_ready
                else (
                    "Gemini 3.8 natural human voice is active. Built-in plausibility and danger-sign rules remain active."
                    if gemini_ready
                    else "key not set — running cleanly with built-in zero-key parser."
                )
            ),
        },
        "disclaimer": (
            "Prototype. Records and flags only — does not diagnose, does not replace a doctor, "
            "and is not connected to official government systems."
        ),
    }


def _build_tts_style(tone: str, language: str) -> str:
    lang_l = (language or "en-IN").lower()
    if lang_l.startswith("kn"):
        locale = "speaking natural, everyday spoken Kannada with warm Indian cadence"
    elif lang_l.startswith("hi"):
        locale = "speaking natural, conversational Hindi with warm Indian cadence"
    else:
        locale = "speaking natural, clear Indian English with warm everyday cadence"

    styles = {
        "danger": f"Caring, urgent, steady Indian female community health supervisor {locale}. Sound protective and clear without panic.",
        "plausibility": f"Gentle, polite, attentive Indian community health companion {locale}, kindly asking to double-check an unusual number.",
        "schedule": f"Warm, friendly, encouraging Indian female health assistant {locale}, reading the morning home-visit schedule smoothly.",
        "saved": f"Warm, reassuring, softly cheerful Indian female health assistant {locale}, confirming the visit record is saved.",
    }
    return styles.get(
        tone,
        f"Calm, warm, human Indian female healthcare helper {locale}. Read each health detail clearly with natural pauses.",
    )


def synthesize_gemini_tts(
    text: str,
    language: str = "en-IN",
    tone: str = "readback",
    voice_name: str = "Kore",
) -> Tuple[bytes, str, str]:
    """Synthesize natural human WAV speech via Gemini 3.8 TTS when GEMINI_API_KEY is configured."""
    clean_text = (text or "").strip()
    if not clean_text:
        raise ValueError("Text is required for speech synthesis.")

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        raise PermissionError("key not set")

    safe_voice = voice_name if voice_name in ALLOWED_TTS_VOICES else "Kore"
    style = _build_tts_style(tone, language)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_TTS_MODEL}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": clean_text[:1200],
                        "speechMetadata": {"style": style},
                    }
                ],
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": safe_voice},
                }
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "aistudio-build"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Gemini TTS error ({exc.code}): {err_body[:240]}") from exc

    parts = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [])
    )
    inline = parts[0].get("inlineData", {}) if parts else {}
    b64_audio = inline.get("data")
    if not b64_audio:
        raise RuntimeError("Gemini TTS returned no audio payload.")
    return base64.b64decode(b64_audio), inline.get("mimeType", "audio/wav"), safe_voice


def synthesize_gnani_tts(
    text: str,
    language: str = "en-IN",
    tone: str = "readback",
    voice_name: str = "Shivani",
) -> Tuple[bytes, str, str, str]:
    """Synthesize natural Indian WAV speech via Gnani AI Vachana Timbre v3.0 (with v2.5 fallback)."""
    clean_text = (text or "").strip()
    if not clean_text:
        raise ValueError("Text is required for speech synthesis.")

    api_key = get_gnani_api_key()
    if not api_key:
        raise PermissionError("key not set")

    safe_lang = language if language in ("kn-IN", "hi-IN", "en-IN") else "en-IN"
    safe_voice = voice_name if voice_name in GNANI_VOICES else "Shivani"
    speed = 0.94 if tone == "plausibility" else (0.96 if tone == "danger" else 1.0)

    last_exc: Optional[Exception] = None
    for model in (GNANI_TTS_MODEL_PRIMARY, GNANI_TTS_MODEL_FALLBACK):
        effective_voice = (
            GNANI_V25_VOICE_MAP.get(safe_voice, "Nalini")
            if model == GNANI_TTS_MODEL_FALLBACK
            else safe_voice
        )
        payload = {
            "text": clean_text[:1200],
            "voice": effective_voice,
            "model": model,
            "language": safe_lang,
            "speed": speed,
            "audio_config": {
                "encoding": "linear_pcm",
                "container": "wav",
                "num_channels": 1,
                "sample_rate": 24000,
                "sample_width": 2,
            },
        }
        req = urllib.request.Request(
            GNANI_TTS_ENDPOINT,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "X-API-Key-ID": api_key,
                "User-Agent": "Sahayika/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                raw = resp.read()
                ctype = (resp.headers.get("Content-Type") or "audio/wav").lower()
                if "application/json" in ctype:
                    parsed = json.loads(raw.decode("utf-8"))
                    b64 = parsed.get("audio") or parsed.get("audio_base64") or ""
                    if not b64:
                        raise GnaniApiError("EMPTY_AUDIO", "Gnani TTS JSON response contained no audio.", 502)
                    audio_bytes = normalize_wav_header_sizes(base64.b64decode(b64))
                    return audio_bytes, parsed.get("mime_type", "audio/wav"), safe_voice, model
                audio_bytes = normalize_wav_header_sizes(raw)
                return audio_bytes, ctype.split(";")[0] if ctype.startswith("audio/") else "audio/wav", safe_voice, model
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="ignore")
            last_exc = _classify_gnani_http_error(exc.code, err_body)
            if exc.code in (401, 403, 429):
                raise last_exc from exc

    raise last_exc or GnaniApiError("GNANI_UPSTREAM_ERROR", "Gnani TTS synthesis failed.", 502)


def transcribe_gnani_stt(
    audio_bytes: bytes,
    language: str = "en-IN",
    filename: str = "visit_note.wav",
) -> Dict[str, Any]:
    """Transcribe a WAV clip via Gnani AI Vachana Prisma v3.0 REST API."""
    api_key = get_gnani_api_key()
    if not api_key:
        raise PermissionError("key not set")
    if not audio_bytes or len(audio_bytes) < 44:
        raise ValueError("Recorded audio clip is empty or too short.")

    safe_lang = language if language in ("kn-IN", "hi-IN", "en-IN") else "en-IN"
    boundary = "----SahayikaGnaniBoundary7MA4YWxkTrZu0gW"
    parts = [
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="audio_file"; filename="{filename}"\r\n'
        f"Content-Type: audio/wav\r\n\r\n".encode("utf-8") + audio_bytes + b"\r\n",
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="model"\r\n\r\n{GNANI_STT_MODEL}\r\n'.encode("utf-8"),
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="language_code"\r\n\r\n{safe_lang}\r\n'.encode("utf-8"),
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="format"\r\n\r\ntranscribe\r\n'.encode("utf-8"),
        f"--{boundary}--\r\n".encode("utf-8"),
    ]
    body = b"".join(parts)
    req = urllib.request.Request(
        GNANI_STT_ENDPOINT,
        data=body,
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "X-API-Key-ID": api_key,
            "User-Agent": "Sahayika/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        raise _classify_gnani_http_error(exc.code, err_body) from exc

    return {
        "transcript": str(data.get("transcript", "")).strip(),
        "detected_language_code": data.get("detected_language_code", safe_lang),
        "model": data.get("model", GNANI_STT_MODEL),
        "provider": "gnani-vachana",
        "processing_time_sec": data.get("processing_time"),
    }


def handle_parse_request(
    transcript: str,
    language: str = "en-IN",
    beneficiary_id: Optional[int] = None,
    overrides: Optional[Dict[str, Any]] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Run full extraction -> plausibility check -> danger-sign evaluation -> readback pipeline."""
    roster = list_beneficiaries(db_path=db_path)
    parsed = parse_visit_transcript(
        transcript=transcript,
        language=language,
        roster=roster,
        beneficiary_id=beneficiary_id,
    )
    fields = parsed["fields"]

    # Apply any single-field voice/manual correction overrides (e.g., re-speaking BP after plausibility alert)
    if overrides:
        for key in (
            "beneficiary_id",
            "beneficiary_name",
            "visit_type",
            "gestation_months",
            "bp_systolic",
            "bp_diastolic",
            "hemoglobin",
            "weight_kg",
            "consent_given",
        ):
            if key in overrides:
                fields[key] = overrides[key]

    plausibility_warnings = validate_plausibility(fields, language=language)
    risk_result = evaluate_danger_signs(fields, plausibility_warnings, language=language)
    readback_text = build_readback_text(
        fields=fields,
        plausibility_warnings=plausibility_warnings,
        danger_signs=risk_result["danger_signs"],
        language=language,
    )

    confidence = parsed["confidence"]
    if plausibility_warnings:
        confidence = round(max(0.25, confidence - 0.35), 2)

    return {
        "fields": fields,
        "plausibility_warnings": plausibility_warnings,
        "danger_signs": risk_result["danger_signs"],
        "risk_level": risk_result["risk_level"],
        "alert_speech": risk_result["alert_speech"],
        "readback_text": readback_text,
        "confidence": confidence,
        "match_score": parsed["match_score"],
        "parser_engine": parsed["parser_engine"],
    }


def handle_save_visit(payload: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Validate consent & plausibility, re-evaluate danger signs, and persist visit."""
    if not payload.get("consent_given"):
        raise ValueError("Beneficiary consent must be confirmed before saving.")

    language = payload.get("language", "en-IN")
    warnings = validate_plausibility(payload, language=language)
    if warnings:
        raise ValueError(warnings[0]["reprompt"])

    risk_result = evaluate_danger_signs(payload, warnings, language=language)
    enriched = dict(payload)
    enriched["danger_signs"] = risk_result["danger_signs"]
    enriched["risk_level"] = risk_result["risk_level"]

    saved = save_visit(enriched, db_path=db_path)
    return {
        "visit": saved,
        "metrics": get_pilot_metrics(db_path=db_path),
    }


__all__ = [
    "init_db",
    "list_beneficiaries",
    "create_beneficiary",
    "list_visits",
    "audit_visit",
    "complete_followup",
    "get_pilot_metrics",
    "export_visits_csv",
    "get_system_settings",
    "load_local_env",
    "normalize_wav_header_sizes",
    "GnaniApiError",
    "get_gnani_api_key",
    "synthesize_gnani_tts",
    "transcribe_gnani_stt",
    "synthesize_gemini_tts",
    "handle_parse_request",
    "handle_save_visit",
]
