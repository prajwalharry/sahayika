"""
Clinical Plausibility Validator, Danger-Sign Rule Engine, and Multilingual Voice Readback.

IMPORTANT DISCLAIMER:
Sahayika records and flags potential danger signs only. It does NOT diagnose,
does NOT replace a doctor, and is NOT connected to official government systems.
"""

from __future__ import annotations

import os
from typing import Any, Dict, List


def get_clinical_thresholds() -> Dict[str, float]:
    """Load configurable danger-sign thresholds from environment variables with safe defaults."""
    def _env_float(name: str, default: float) -> float:
        raw = os.environ.get(name, "").strip()
        if not raw:
            return default
        try:
            return float(raw)
        except ValueError:
            return default

    return {
        "bp_high_systolic": int(_env_float("BP_HIGH_SYSTOLIC", 140)),
        "bp_high_diastolic": int(_env_float("BP_HIGH_DIASTOLIC", 90)),
        "hb_low_threshold": round(_env_float("HB_LOW_THRESHOLD", 7.0), 1),
    }


def _lang_key(language: str) -> str:
    lang = (language or "en-IN").lower()
    if lang.startswith("kn"):
        return "kn"
    if lang.startswith("hi"):
        return "hi"
    return "en"


def validate_plausibility(fields: Dict[str, Any], language: str = "en-IN") -> List[Dict[str, Any]]:
    """
    Validate extracted numeric vitals against clinically plausible bounds.

    Flags likely speech-recognition errors (e.g., systolic BP = 15 instead of 150)
    with a specific spoken re-prompt message in the worker's chosen language.
    """
    lk = _lang_key(language)
    warnings: List[Dict[str, Any]] = []

    bp_sys = fields.get("bp_systolic")
    bp_dia = fields.get("bp_diastolic")
    hb = fields.get("hemoglobin")
    weight_kg = fields.get("weight_kg")
    gestation = fields.get("gestation_months")

    if bp_sys is not None:
        if bp_sys < 70 or bp_sys > 250:
            reprompts = {
                "en": f"Blood pressure {bp_sys} looks unlikely. Please say the blood pressure again.",
                "hi": f"ब्लड प्रेशर {bp_sys} सही नहीं लग रहा है। कृपया ब्लड प्रेशर दोबारा बोलें।",
                "kn": f"ರಕ್ತದೊತ್ತಡ {bp_sys} ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ರಕ್ತದೊತ್ತಡವನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
            }
            warnings.append(
                {
                    "field": "bp_systolic",
                    "value": bp_sys,
                    "code": "likely_asr_error",
                    "severity": "warning",
                    "expected_range": "70–250 mmHg",
                    "message": reprompts[lk],
                    "reprompt": reprompts[lk],
                }
            )
        elif bp_dia is None:
            # Systolic was plausible (e.g. 140) but diastolic missing
            reprompts = {
                "en": f"Only top blood pressure {bp_sys} was heard. Please say both numbers, like {bp_sys} by 90.",
                "hi": f"केवल ऊपर का ब्लड प्रेशर {bp_sys} सुना गया। कृपया दोनों नंबर बोलें, जैसे {bp_sys} बटा 90।",
                "kn": f"ಮೇಲಿನ ರಕ್ತದೊತ್ತಡ {bp_sys} ಮಾತ್ರ ಕೇಳಿಸಿತು. ದಯವಿಟ್ಟು ಎರಡೂ ಸಂಖ್ಯೆಗಳನ್ನು ಹೇಳಿ, ಉದಾಹರಣೆಗೆ {bp_sys} ಬೈ 90.",
            }
            warnings.append(
                {
                    "field": "bp_diastolic",
                    "value": None,
                    "code": "incomplete_bp",
                    "severity": "warning",
                    "expected_range": "40–160 mmHg",
                    "message": reprompts[lk],
                    "reprompt": reprompts[lk],
                }
            )

    if bp_dia is not None and (bp_dia < 40 or bp_dia > 160):
        reprompts = {
            "en": f"Lower blood pressure {bp_dia} looks unlikely. Please say the blood pressure again.",
            "hi": f"नीचे का ब्लड प्रेशर {bp_dia} सही नहीं लग रहा है। कृपया ब्लड प्रेशर दोबारा बोलें।",
            "kn": f"ಕೆಳಗಿನ ರಕ್ತದೊತ್ತಡ {bp_dia} ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ರಕ್ತದೊತ್ತಡವನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
        }
        warnings.append(
            {
                "field": "bp_diastolic",
                "value": bp_dia,
                "code": "likely_asr_error",
                "severity": "warning",
                "expected_range": "40–160 mmHg",
                "message": reprompts[lk],
                "reprompt": reprompts[lk],
            }
        )

    if (
        bp_sys is not None
        and bp_dia is not None
        and 70 <= bp_sys <= 250
        and 40 <= bp_dia <= 160
        and bp_sys <= bp_dia
    ):
        reprompts = {
            "en": f"Blood pressure {bp_sys} by {bp_dia} seems reversed. Please say the blood pressure again.",
            "hi": f"ब्लड प्रेशर {bp_sys} बटा {bp_dia} उल्टा लग रहा है। कृपया दोबारा बोलें।",
            "kn": f"ರಕ್ತದೊತ್ತಡ {bp_sys} ಬೈ {bp_dia} ತಿರುವುಮುರುವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.",
        }
        warnings.append(
            {
                "field": "bp_systolic",
                "value": f"{bp_sys}/{bp_dia}",
                "code": "inverted_bp",
                "severity": "warning",
                "expected_range": "Systolic > Diastolic",
                "message": reprompts[lk],
                "reprompt": reprompts[lk],
            }
        )

    if weight_kg is not None and (weight_kg < 1.0 or weight_kg > 150.0):
        reprompts = {
            "en": f"Weight {weight_kg} kg looks unlikely. Please say the weight again.",
            "hi": f"वजन {weight_kg} किलो सही नहीं लग रहा है। कृपया वजन दोबारा बोलें।",
            "kn": f"ತೂಕ {weight_kg} ಕೆಜಿ ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ತೂಕವನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
        }
        warnings.append(
            {
                "field": "weight_kg",
                "value": weight_kg,
                "code": "likely_asr_error",
                "severity": "warning",
                "expected_range": "1–150 kg",
                "message": reprompts[lk],
                "reprompt": reprompts[lk],
            }
        )

    if hb is not None and (hb < 2.0 or hb > 22.0):
        reprompts = {
            "en": f"Hemoglobin {hb} looks unlikely. Please say the hemoglobin value again.",
            "hi": f"हीमोग्लोबिन {hb} सही नहीं लग रहा है। कृपया हीमोग्लोबिन दोबारा बोलें।",
            "kn": f"ಹಿಮೋಗ್ಲೋಬಿನ್ {hb} ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಹಿಮೋಗ್ಲೋಬಿನ್ ಮೌಲ್ಯವನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
        }
        warnings.append(
            {
                "field": "hemoglobin",
                "value": hb,
                "code": "likely_asr_error",
                "severity": "warning",
                "expected_range": "2.0–22.0 g/dL",
                "message": reprompts[lk],
                "reprompt": reprompts[lk],
            }
        )

    if gestation is not None and (gestation < 1 or gestation > 10):
        reprompts = {
            "en": f"Pregnancy duration {gestation} months looks unlikely. Please confirm the months.",
            "hi": f"गर्भावस्था के {gestation} महीने सही नहीं लग रहे। कृपया महीने दोबारा बताएं।",
            "kn": f"ಗರ್ಭಾವಸ್ಥೆಯ {gestation} ತಿಂಗಳು ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ತಿಂಗಳನ್ನು ಮತ್ತೆ ಹೇಳಿ.",
        }
        warnings.append(
            {
                "field": "gestation_months",
                "value": gestation,
                "code": "unlikely_gestation",
                "severity": "warning",
                "expected_range": "1–10 months",
                "message": reprompts[lk],
                "reprompt": reprompts[lk],
            }
        )

    return warnings


def evaluate_danger_signs(
    fields: Dict[str, Any],
    plausibility_warnings: List[Dict[str, Any]],
    language: str = "en-IN",
) -> Dict[str, Any]:
    """
    Evaluate pregnancy and child-health danger signs using configurable thresholds.

    Skips vitals that have active plausibility errors so ASR glitches (e.g., BP 15)
    do not produce misleading clinical alerts.
    """
    thresholds = get_clinical_thresholds()
    lk = _lang_key(language)
    implausible_fields = {w["field"] for w in plausibility_warnings}

    danger_signs: List[Dict[str, Any]] = []
    high_risk = False
    moderate_risk = False

    bp_sys = fields.get("bp_systolic")
    bp_dia = fields.get("bp_diastolic")
    hb = fields.get("hemoglobin")

    # 1. High blood pressure check
    bp_sys_ok = bp_sys is not None and "bp_systolic" not in implausible_fields
    bp_dia_ok = bp_dia is not None and "bp_diastolic" not in implausible_fields
    if (bp_sys_ok and bp_sys >= thresholds["bp_high_systolic"]) or (
        bp_dia_ok and bp_dia >= thresholds["bp_high_diastolic"]
    ):
        bp_str = f"{bp_sys}/{bp_dia}" if bp_dia is not None else f"{bp_sys}"
        high_risk = True
        danger_signs.append(
            {
                "code": "high_bp",
                "severity": "high",
                "title": f"High Blood Pressure ({bp_str} mmHg)",
                "guidance": (
                    f"BP exceeds safe threshold ({thresholds['bp_high_systolic']}/{thresholds['bp_high_diastolic']}). "
                    "Advise immediate PHC / doctor checkup and schedule 48-hour follow-up."
                ),
            }
        )

    # 2. Severe anemia (low hemoglobin)
    if hb is not None and "hemoglobin" not in implausible_fields and hb < thresholds["hb_low_threshold"]:
        high_risk = True
        danger_signs.append(
            {
                "code": "severe_anemia",
                "severity": "high",
                "title": f"Low Hemoglobin ({hb} g/dL)",
                "guidance": (
                    f"Hemoglobin is below {thresholds['hb_low_threshold']} g/dL. "
                    "Refer to PHC medical officer urgently and follow up within 48 hours."
                ),
            }
        )

    # 3. Symptom-based danger signs
    high_severity_codes = {
        "swelling_edema": (
            "Swelling / Edema",
            "Swelling of feet or face during pregnancy is a warning sign. Refer to PHC doctor promptly.",
        ),
        "bleeding": (
            "Bleeding Reported",
            "Any bleeding during pregnancy or postpartum requires urgent referral to a health facility.",
        ),
        "blurred_vision": (
            "Blurred Vision",
            "Blurred vision can signal severe pregnancy blood pressure complications. Refer urgently.",
        ),
        "severe_headache": (
            "Severe Headache",
            "Severe headache with pregnancy needs prompt medical review at the PHC.",
        ),
        "high_fever": (
            "High Fever",
            "High fever in pregnancy or young children requires immediate nurse or doctor assessment.",
        ),
        "reduced_fetal_movement": (
            "Reduced Fetal Movement",
            "Reduced baby movement requires urgent checkup at the nearest health center.",
        ),
        "convulsions": (
            "Convulsions / Fits",
            "Emergency danger sign. Arrange immediate transport to the nearest hospital / PHC.",
        ),
    }

    for sym in fields.get("symptoms", []):
        code = sym["code"] if isinstance(sym, dict) else str(sym)
        if code in high_severity_codes:
            title, guidance = high_severity_codes[code]
            high_risk = True
            danger_signs.append(
                {
                    "code": code,
                    "severity": "high",
                    "title": title,
                    "guidance": guidance,
                }
            )
        elif code == "missed_vaccine":
            moderate_risk = True
            danger_signs.append(
                {
                    "code": "missed_vaccine",
                    "severity": "moderate",
                    "title": "Missed / Overdue Vaccination",
                    "guidance": "Remind family of the next immunization session at the Anganwadi / sub-center.",
                }
            )

    risk_level = "high" if high_risk else ("moderate" if moderate_risk else "normal")

    # Build spoken alert message when danger signs are detected
    alert_speech = ""
    if risk_level == "high":
        sign_names = ", ".join(d["title"] for d in danger_signs)
        templates = {
            "en": f"Danger sign alert! {sign_names}. Please advise an immediate visit to the doctor or health center. A 48-hour follow-up will be scheduled.",
            "hi": f"खतरे का संकेत! {sign_names}। कृपया तुरंत डॉक्टर या स्वास्थ्य केंद्र जाने की सलाह दें। 48 घंटे में फॉलो-अप जोड़ा जाएगा।",
            "kn": f"ಅಪಾಯದ ಸೂಚನೆ! {sign_names}. ದಯವಿಟ್ಟು ತಕ್ಷಣ ವೈದ್ಯರು ಅಥವಾ ಆರೋಗ್ಯ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಲು ತಿಳಿಸಿ. 48 ಗಂಟೆಗಳ ಫಾಲೋ-ಅಪ್ ನಿಗದಿಯಾಗುತ್ತದೆ.",
        }
        alert_speech = templates[lk]
    elif risk_level == "moderate":
        templates = {
            "en": "Attention: Overdue vaccination noted. Please remind the family about the next immunization session.",
            "hi": "ध्यान दें: टीकाकरण बाकी है। कृपया परिवार को अगले टीकाकरण सत्र के बारे में बताएं।",
            "kn": "ಗಮನಿಸಿ: ಲಸಿಕೆ ಬಾಕಿ ಇದೆ. ದಯವಿಟ್ಟು ಮುಂದಿನ ಲಸಿಕೆ ದಿನದ ಬಗ್ಗೆ ಕುಟುಂಬಕ್ಕೆ ತಿಳಿಸಿ.",
        }
        alert_speech = templates[lk]

    return {
        "danger_signs": danger_signs,
        "risk_level": risk_level,
        "alert_speech": alert_speech,
        "thresholds": thresholds,
    }


def build_readback_text(
    fields: Dict[str, Any],
    plausibility_warnings: List[Dict[str, Any]],
    danger_signs: List[Dict[str, Any]],
    language: str = "en-IN",
) -> str:
    """
    Generate spoken readback confirming every extracted field in Kannada, Hindi, or English.
    """
    lk = _lang_key(language)

    # If plausibility check failed, speak the specific re-prompt first
    if plausibility_warnings:
        return " ".join(w["reprompt"] for w in plausibility_warnings)

    name = fields.get("beneficiary_name") or "Beneficiary"
    visit_type = fields.get("visit_type") or "ANC"
    gestation = fields.get("gestation_months")
    bp_sys = fields.get("bp_systolic")
    bp_dia = fields.get("bp_diastolic")
    hb = fields.get("hemoglobin")
    weight_kg = fields.get("weight_kg")
    symptoms = [s["label"] if isinstance(s, dict) else str(s) for s in fields.get("symptoms", [])]
    interventions = fields.get("interventions", [])

    parts: List[str] = []

    if lk == "hi":
        parts.append(f"{name}, {visit_type} विजिट।")
        if gestation:
            parts.append(f"गर्भावस्था {gestation} महीने।")
        if bp_sys is not None and bp_dia is not None:
            parts.append(f"ब्लड प्रेशर {bp_sys} बटा {bp_dia}।")
        if hb is not None:
            parts.append(f"हीमोग्लोबिन {hb}।")
        if weight_kg is not None:
            parts.append(f"वजन {weight_kg} किलो।")
        if symptoms:
            parts.append(f"लक्षण: {', '.join(symptoms)}।")
        if interventions:
            parts.append(f"दिया गया: {', '.join(interventions)}।")
        if danger_signs:
            parts.append("चेतावनी: खतरे के संकेत मिले हैं।")
        parts.append("क्या यह जानकारी सही है? सेव करने के लिए हां बोलें या दोबारा रिकॉर्ड करने के लिए नहीं बोलें।")
    elif lk == "kn":
        parts.append(f"{name}, {visit_type} ಭೇಟಿ.")
        if gestation:
            parts.append(f"ಗರ್ಭಾವಸ್ಥೆ {gestation} ತಿಂಗಳು.")
        if bp_sys is not None and bp_dia is not None:
            parts.append(f"ರಕ್ತದೊತ್ತಡ {bp_sys} ಬೈ {bp_dia}.")
        if hb is not None:
            parts.append(f"ಹಿಮೋಗ್ಲೋಬಿನ್ {hb}.")
        if weight_kg is not None:
            parts.append(f"ತೂಕ {weight_kg} ಕೆಜಿ.")
        if symptoms:
            parts.append(f"ಲಕ್ಷಣಗಳು: {', '.join(symptoms)}.")
        if interventions:
            parts.append(f"ನೀಡಲಾಗಿದೆ: {', '.join(interventions)}.")
        if danger_signs:
            parts.append("ಎಚ್ಚರಿಕೆ: ಅಪಾಯದ ಸೂಚನೆಗಳು ಕಂಡುಬಂದಿವೆ.")
        parts.append("ಇದು ಸರಿಯಾಗಿದೆಯೇ? ಉಳಿಸಲು ಹೌದು ಎಂದು ಹೇಳಿ ಅಥವಾ ಮತ್ತೆ ರೆಕಾರ್ಡ್ ಮಾಡಲು ಇಲ್ಲ ಎಂದು ಹೇಳಿ.")
    else:
        parts.append(f"{name}, {visit_type} visit.")
        if gestation:
            parts.append(f"{gestation} months pregnant.")
        if bp_sys is not None and bp_dia is not None:
            parts.append(f"Blood pressure {bp_sys} by {bp_dia}.")
        if hb is not None:
            parts.append(f"Hemoglobin {hb} grams per deciliter.")
        if weight_kg is not None:
            parts.append(f"Weight {weight_kg} kilograms.")
        if symptoms:
            parts.append(f"Symptoms noted: {', '.join(symptoms)}.")
        if interventions:
            parts.append(f"Given: {', '.join(interventions)}.")
        if danger_signs:
            parts.append("Warning: danger signs flagged for follow-up.")
        parts.append("Is this right? Say Yes to save, or No to re-record.")

    return " ".join(parts)
