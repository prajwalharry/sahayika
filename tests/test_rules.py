"""Unit tests for app/rules.py (pytest and unittest compatible)."""

import os
import unittest

from app.rules import (
    build_readback_text,
    evaluate_danger_signs,
    get_clinical_thresholds,
    validate_plausibility,
)


class TestClinicalRules(unittest.TestCase):
    def test_bp_15_triggers_plausibility_error_and_reprompt(self):
        fields = {
            "beneficiary_name": "Anitha Gowda",
            "visit_type": "ANC",
            "bp_systolic": 15,
            "bp_diastolic": None,
            "hemoglobin": None,
            "weight_kg": 52.0,
            "gestation_months": 5,
            "symptoms": [],
            "interventions": ["Iron & Folic Acid (IFA) tablets"],
        }
        warnings = validate_plausibility(fields, language="en-IN")
        self.assertEqual(len(warnings), 1)
        self.assertEqual(warnings[0]["field"], "bp_systolic")
        self.assertEqual(warnings[0]["code"], "likely_asr_error")
        self.assertIn("15", warnings[0]["reprompt"])

        # Ensure implausible BP=15 does not generate a false high-BP danger sign
        risk = evaluate_danger_signs(fields, warnings, language="en-IN")
        self.assertEqual(risk["risk_level"], "normal")
        self.assertEqual(risk["danger_signs"], [])

        readback = build_readback_text(fields, warnings, risk["danger_signs"], language="en-IN")
        self.assertIn("looks unlikely", readback.lower())

    def test_unlikely_weight_and_diastolic_flagged(self):
        fields = {
            "bp_systolic": 120,
            "bp_diastolic": 18,
            "weight_kg": 0.4,
            "hemoglobin": 10.5,
        }
        warnings = validate_plausibility(fields, language="hi-IN")
        flagged_fields = {w["field"] for w in warnings}
        self.assertIn("bp_diastolic", flagged_fields)
        self.assertIn("weight_kg", flagged_fields)

    def test_high_risk_bp_and_swelling_flag_danger_signs(self):
        fields = {
            "beneficiary_name": "Sunita Devi",
            "visit_type": "ANC",
            "gestation_months": 7,
            "bp_systolic": 150,
            "bp_diastolic": 95,
            "hemoglobin": 9.8,
            "weight_kg": 58.0,
            "symptoms": [{"code": "swelling_edema", "label": "Swelling / Edema"}],
            "interventions": ["Iron & Folic Acid (IFA) tablets"],
        }
        warnings = validate_plausibility(fields, language="en-IN")
        self.assertEqual(warnings, [])

        risk = evaluate_danger_signs(fields, warnings, language="en-IN")
        self.assertEqual(risk["risk_level"], "high")
        codes = {d["code"] for d in risk["danger_signs"]}
        self.assertIn("high_bp", codes)
        self.assertIn("swelling_edema", codes)
        self.assertIn("48-hour follow-up", risk["alert_speech"])

    def test_low_hemoglobin_flags_severe_anemia(self):
        fields = {
            "bp_systolic": 116,
            "bp_diastolic": 74,
            "hemoglobin": 6.4,
            "symptoms": [],
        }
        warnings = validate_plausibility(fields, language="en-IN")
        risk = evaluate_danger_signs(fields, warnings, language="en-IN")
        self.assertEqual(risk["risk_level"], "high")
        self.assertEqual(risk["danger_signs"][0]["code"], "severe_anemia")

    def test_normal_visit_generates_multilingual_readback(self):
        fields = {
            "beneficiary_name": "Lakshmi Bai",
            "visit_type": "ANC",
            "gestation_months": 6,
            "bp_systolic": 120,
            "bp_diastolic": 80,
            "hemoglobin": 10.8,
            "weight_kg": 57.0,
            "symptoms": [],
            "interventions": ["Iron & Folic Acid (IFA) tablets"],
        }
        readback_kn = build_readback_text(fields, [], [], language="kn-IN")
        self.assertIn("Lakshmi Bai", readback_kn)
        self.assertIn("120", readback_kn)
        self.assertIn("ಹೌದು", readback_kn)

        readback_hi = build_readback_text(fields, [], [], language="hi-IN")
        self.assertIn("ब्लड प्रेशर 120 बटा 80", readback_hi)

    def test_env_configurable_thresholds(self):
        old_sys = os.environ.get("BP_HIGH_SYSTOLIC")
        try:
            os.environ["BP_HIGH_SYSTOLIC"] = "135"
            thresholds = get_clinical_thresholds()
            self.assertEqual(thresholds["bp_high_systolic"], 135)
        finally:
            if old_sys is None:
                os.environ.pop("BP_HIGH_SYSTOLIC", None)
            else:
                os.environ["BP_HIGH_SYSTOLIC"] = old_sys


if __name__ == "__main__":
    unittest.main()
