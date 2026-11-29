"""Unit tests for app/storage.py and app/service.py (persistence, follow-ups, KPIs, key-not-set)."""

import os
import struct
import tempfile
import unittest
from pathlib import Path

from app.service import (
    get_gnani_api_key,
    get_system_settings,
    handle_save_visit,
    normalize_wav_header_sizes,
)
from app.storage import (
    audit_visit,
    complete_followup,
    export_visits_csv,
    get_pilot_metrics,
    init_db,
    list_beneficiaries,
    list_visits,
)


class TestStorageAndKPIs(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test_sahayika.db"
        init_db(self.db_path)

    def tearDown(self):
        self._tmp.cleanup()

    def test_first_boot_seeds_eight_beneficiaries(self):
        bens = list_beneficiaries(self.db_path)
        self.assertEqual(len(bens), 8)
        names = {b["name"] for b in bens}
        self.assertIn("Sunita Devi", names)
        self.assertIn("Lakshmi Bai", names)

    def test_save_high_risk_visit_schedules_48h_followup_and_updates_kpis(self):
        bens = list_beneficiaries(self.db_path)
        sunita = next(b for b in bens if b["name"] == "Sunita Devi")

        saved_res = handle_save_visit(
            {
                "beneficiary_id": sunita["id"],
                "beneficiary_name": sunita["name"],
                "visit_type": "ANC",
                "language": "hi-IN",
                "raw_transcript": "Sunita Devi 7 months pregnant BP 150 by 95 swelling in feet",
                "gestation_months": 7,
                "bp_systolic": 150,
                "bp_diastolic": 95,
                "symptoms": [{"code": "swelling_edema", "label": "Swelling / Edema"}],
                "interventions": ["Iron & Folic Acid (IFA) tablets"],
                "duration_sec": 6.0,
                "consent_given": True,
                "edited_fields": [],
            },
            db_path=self.db_path,
        )
        visit = saved_res["visit"]
        self.assertEqual(visit["risk_level"], "high")
        self.assertTrue(visit["followup_required"])
        self.assertFalse(visit["followup_completed"])
        self.assertTrue(visit["consent_given"])
        self.assertIsNotNone(visit["consent_timestamp"])

        # Beneficiary should now show 48h follow-up on the due list
        updated_sunita = next(b for b in list_beneficiaries(self.db_path) if b["id"] == sunita["id"])
        self.assertEqual(updated_sunita["due_status"], "followup_48h")

        # Complete 48h follow-up and verify KPI updates
        complete_followup(visit["id"], db_path=self.db_path)
        metrics = get_pilot_metrics(self.db_path)
        self.assertGreater(metrics["followup_48h_pct"], 0.0)
        self.assertLess(metrics["avg_record_seconds"], 60.0)
        self.assertEqual(metrics["same_day_pct"], 100.0)

        # Supervisor marks record as corrected -> accuracy percentage decreases accordingly
        before_acc = metrics["accuracy_pct"]
        audit_visit(visit["id"], status="corrected", notes="BP updated", db_path=self.db_path)
        after_metrics = get_pilot_metrics(self.db_path)
        self.assertLess(after_metrics["accuracy_pct"], before_acc)

    def test_save_visit_requires_consent_and_plausible_vitals(self):
        with self.assertRaises(ValueError):
            handle_save_visit(
                {
                    "beneficiary_name": "Sunita Devi",
                    "visit_type": "ANC",
                    "bp_systolic": 120,
                    "bp_diastolic": 80,
                    "consent_given": False,
                },
                db_path=self.db_path,
            )

        with self.assertRaises(ValueError):
            handle_save_visit(
                {
                    "beneficiary_name": "Anitha Gowda",
                    "visit_type": "ANC",
                    "bp_systolic": 15,
                    "bp_diastolic": None,
                    "consent_given": True,
                },
                db_path=self.db_path,
            )

    def test_csv_export_contains_header_and_rows(self):
        csv_text = export_visits_csv(self.db_path)
        self.assertIn("Beneficiary Name", csv_text)
        self.assertIn("Raw Spoken Transcript", csv_text)
        self.assertGreaterEqual(len(list_visits(db_path=self.db_path)), 3)

    def test_missing_api_keys_report_key_not_set(self):
        old_gn = os.environ.pop("GNANI_API_KEY", None)
        old_va = os.environ.pop("VACHANA_API_KEY", None)
        old_g = os.environ.pop("GEMINI_API_KEY", None)
        old_s = os.environ.pop("SPEECH_API_KEY", None)
        try:
            settings = get_system_settings()
            self.assertEqual(settings["optional_ai"]["gnani_api_key_status"], "key not set")
            self.assertEqual(settings["optional_ai"]["gemini_api_key_status"], "key not set")
            self.assertEqual(settings["optional_ai"]["speech_api_key_status"], "key not set")
        finally:
            if old_gn is not None:
                os.environ["GNANI_API_KEY"] = old_gn
            if old_va is not None:
                os.environ["VACHANA_API_KEY"] = old_va
            if old_g is not None:
                os.environ["GEMINI_API_KEY"] = old_g
            if old_s is not None:
                os.environ["SPEECH_API_KEY"] = old_s

    def test_gnani_key_resolution_and_wav_header_normalization(self):
        old_gn = os.environ.pop("GNANI_API_KEY", None)
        try:
            os.environ["GNANI_API_KEY"] = "vach_test_env_key"
            self.assertEqual(get_gnani_api_key(), "vach_test_env_key")
            settings = get_system_settings()
            self.assertEqual(settings["voice_tts"]["provider"], "gnani-vachana")
            self.assertEqual(settings["optional_ai"]["gnani_api_key_status"], "configured")
        finally:
            os.environ.pop("GNANI_API_KEY", None)
            if old_gn is not None:
                os.environ["GNANI_API_KEY"] = old_gn

        wav = bytearray(60)
        wav[0:4] = b"RIFF"
        struct.pack_into("<I", wav, 4, 0xFFFFFFFF)
        wav[8:12] = b"WAVE"
        wav[12:16] = b"fmt "
        struct.pack_into("<I", wav, 16, 16)
        struct.pack_into("<HHIIHH", wav, 20, 1, 1, 24000, 48000, 2, 16)
        wav[36:40] = b"data"
        struct.pack_into("<I", wav, 40, 0xFFFFFFFF)

        fixed = normalize_wav_header_sizes(bytes(wav))
        self.assertEqual(struct.unpack_from("<I", fixed, 4)[0], 52)
        self.assertEqual(struct.unpack_from("<I", fixed, 40)[0], 16)


if __name__ == "__main__":
    unittest.main()
