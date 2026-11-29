"""
FastAPI backend for Sahayika — Voice-First Field Assistant for ASHA & Anganwadi Workers.

Serves all /api/* endpoints and the plain HTML/CSS/JS frontend from app/static on port 3000.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import base64

from app.service import (
    GEMINI_TTS_MODEL,
    GnaniApiError,
    audit_visit,
    complete_followup,
    create_beneficiary,
    export_visits_csv,
    get_gnani_api_key,
    get_pilot_metrics,
    get_system_settings,
    handle_parse_request,
    handle_save_visit,
    init_db,
    list_beneficiaries,
    list_visits,
    load_local_env,
    synthesize_gemini_tts,
    synthesize_gnani_tts,
    transcribe_gnani_stt,
)

STATIC_DIR = Path(__file__).resolve().parent / "static"

app = FastAPI(
    title="Sahayika API",
    description="Voice-first health visit assistant for ASHA & Anganwadi frontline health workers.",
    version="1.0.0",
)


@app.on_event("startup")
def on_startup() -> None:
    load_local_env()
    init_db()


class BeneficiaryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    name_local: str = ""
    category: str = "Pregnant Mother"
    age_display: str = "25 yrs"
    ward: str = "Ward 1"
    gestation_months: Optional[int] = None
    due_visit_type: str = "ANC"
    due_status: str = "due_today"
    due_note: str = "Scheduled home visit"
    high_risk: bool = False
    next_due_date: Optional[str] = None


class ParseRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    language: str = "en-IN"
    beneficiary_id: Optional[int] = None
    overrides: Optional[Dict[str, Any]] = None


class VisitCreate(BaseModel):
    beneficiary_id: Optional[int] = None
    beneficiary_name: str = Field(..., min_length=1)
    visit_type: str = "ANC"
    language: str = "en-IN"
    raw_transcript: str = ""
    gestation_months: Optional[int] = None
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    hemoglobin: Optional[float] = None
    weight_kg: Optional[float] = None
    symptoms: List[Any] = Field(default_factory=list)
    interventions: List[str] = Field(default_factory=list)
    duration_sec: float = Field(default=12.0, ge=0.0)
    consent_given: bool = False
    edited_fields: List[str] = Field(default_factory=list)
    visit_date: Optional[str] = None


class AuditRequest(BaseModel):
    status: str = Field(..., pattern="^(verified|corrected)$")
    notes: str = ""


class TtsPayload(BaseModel):
    text: str = Field(..., min_length=1, max_length=1200)
    language: str = "en-IN"
    tone: str = "readback"
    voiceName: str = "Shivani"


class SttPayload(BaseModel):
    audioBase64: str = Field(..., min_length=16)
    language: str = "en-IN"


@app.get("/api/health")
def api_health() -> Dict[str, Any]:
    init_db()
    return {
        "status": "ok",
        "service": "sahayika",
        "settings": get_system_settings(),
    }


@app.get("/api/settings")
def api_settings() -> Dict[str, Any]:
    return get_system_settings()


@app.get("/api/tts/status")
def api_tts_status() -> Dict[str, Any]:
    return get_system_settings()["voice_tts"]


@app.get("/api/live/status")
def api_live_status() -> Dict[str, Any]:
    settings = get_system_settings()
    tts = settings["voice_tts"]
    gnani = tts.get("gnani", {})
    gemini_status = settings["optional_ai"]["gemini_api_key_status"]
    return {
        "available": tts["available"],
        "active_provider": "gnani-vachana" if gnani.get("available") else tts.get("provider", "none"),
        "model": f"{gnani.get('stt_model', 'prisma-v3.0')} + {gnani.get('tts_model', 'timbre-v3.0')}"
        if gnani.get("available")
        else tts["model"],
        "stt_path": "/api/stt",
        "tts_path": "/api/tts",
        "status": tts["status"],
        "default_voice": tts["default_voice"],
        "voices": tts["voices"],
        "gnani": gnani,
        "gemini": {
            "available": gemini_status == "configured",
            "status": gemini_status,
        },
    }


@app.post("/api/tts")
def api_tts(payload: TtsPayload) -> Response:
    if get_gnani_api_key():
        try:
            wav_bytes, mime_type, safe_voice, model = synthesize_gnani_tts(
                text=payload.text,
                language=payload.language,
                tone=payload.tone,
                voice_name=payload.voiceName,
            )
            return Response(
                content=wav_bytes,
                media_type=mime_type,
                headers={
                    "X-TTS-Provider": "gnani-vachana",
                    "X-TTS-Engine": model,
                    "X-TTS-Voice": safe_voice,
                    "Cache-Control": "no-store",
                },
            )
        except GnaniApiError as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={
                    "code": exc.code,
                    "detail": str(exc),
                    "provider": "gnani-vachana",
                    "fallback": False,
                },
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    try:
        wav_bytes, mime_type, safe_voice = synthesize_gemini_tts(
            text=payload.text,
            language=payload.language,
            tone=payload.tone,
            voice_name=payload.voiceName,
        )
        return Response(
            content=wav_bytes,
            media_type=mime_type,
            headers={
                "X-TTS-Provider": "gemini-tts",
                "X-TTS-Engine": GEMINI_TTS_MODEL,
                "X-TTS-Voice": safe_voice,
                "Cache-Control": "no-store",
            },
        )
    except PermissionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/api/stt")
def api_stt(payload: SttPayload) -> Any:
    try:
        audio_bytes = base64.b64decode(payload.audioBase64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 audio payload.") from exc
    if len(audio_bytes) < 44 or len(audio_bytes) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Audio clip must be a valid WAV recording under 8 MB.")
    try:
        return transcribe_gnani_stt(audio_bytes=audio_bytes, language=payload.language)
    except PermissionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except GnaniApiError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={"code": exc.code, "detail": str(exc)},
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.get("/api/beneficiaries")
def api_list_beneficiaries() -> Dict[str, Any]:
    return {"beneficiaries": list_beneficiaries()}


@app.post("/api/beneficiaries", status_code=201)
def api_create_beneficiary(payload: BeneficiaryCreate) -> Dict[str, Any]:
    created = create_beneficiary(payload.model_dump())
    return {"beneficiary": created}


@app.post("/api/parse")
def api_parse(payload: ParseRequest) -> Dict[str, Any]:
    return handle_parse_request(
        transcript=payload.transcript,
        language=payload.language,
        beneficiary_id=payload.beneficiary_id,
        overrides=payload.overrides,
    )


@app.post("/api/visits", status_code=201)
def api_save_visit(payload: VisitCreate) -> Dict[str, Any]:
    try:
        return handle_save_visit(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/visits")
def api_list_visits(risk_level: Optional[str] = Query(default=None)) -> Dict[str, Any]:
    return {"visits": list_visits(risk_level=risk_level)}


@app.post("/api/visits/{visit_id}/audit")
def api_audit_visit(visit_id: int, payload: AuditRequest) -> Dict[str, Any]:
    updated = audit_visit(visit_id=visit_id, status=payload.status, notes=payload.notes)
    if not updated:
        raise HTTPException(status_code=404, detail="Visit not found")
    return {"visit": updated, "metrics": get_pilot_metrics()}


@app.post("/api/visits/{visit_id}/followup")
def api_complete_followup(visit_id: int) -> Dict[str, Any]:
    updated = complete_followup(visit_id=visit_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Visit not found")
    return {"visit": updated, "metrics": get_pilot_metrics()}


@app.get("/api/metrics")
def api_metrics() -> Dict[str, Any]:
    return get_pilot_metrics()


@app.get("/api/export/csv")
def api_export_csv() -> PlainTextResponse:
    csv_body = export_visits_csv()
    return PlainTextResponse(
        content=csv_body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="sahayika_visits_export.csv"'},
    )


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index() -> FileResponse:
    return FileResponse(str(STATIC_DIR / "index.html"))
