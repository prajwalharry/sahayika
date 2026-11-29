"""Unit tests for app/parser.py (pytest and unittest compatible)."""

import unittest

from app.parser import fuzzy_match_beneficiary, normalize_transcript, parse_visit_transcript


SAMPLE_ROSTER = [
    {"id": 1, "name": "Sunita Devi", "name_local": "सुनीता देवी / ಸುನೀತಾ ದೇವಿ", "category": "Pregnant Mother", "gestation_months": 7, "due_visit_type": "ANC"},
    {"id": 2, "name": "Lakshmi Bai", "name_local": "लक्ष्मी बाई / ಲಕ್ಷ್ಮಿ ಬಾಯಿ", "category": "Pregnant Mother", "gestation_months": 6, "due_visit_type": "ANC"},
    {"id": 3, "name": "Anitha Gowda", "name_local": "ಅನಿತಾ ಗೌಡ", "category": "Pregnant Mother", "gestation_months": 5, "due_visit_type": "ANC"},
    {"id": 4, "name": "Aarav Kumar", "name_local": "ಆರವ್ ಕುಮಾರ್", "category": "Child", "gestation_months": None, "due_visit_type": "Immunization"},
]


class TestMultilingualParser(unittest.TestCase):
    def test_english_high_risk_anc_visit(self):
        result = parse_visit_transcript(
            "Sunita Devi, 7 months pregnant, BP 150 by 95, swelling in feet, iron tablets given",
            language="en-IN",
            roster=SAMPLE_ROSTER,
        )
        f = result["fields"]
        self.assertEqual(f["beneficiary_id"], 1)
        self.assertEqual(f["beneficiary_name"], "Sunita Devi")
        self.assertEqual(f["visit_type"], "ANC")
        self.assertEqual(f["gestation_months"], 7)
        self.assertEqual(f["bp_systolic"], 150)
        self.assertEqual(f["bp_diastolic"], 95)
        self.assertIn("swelling_edema", [s["code"] for s in f["symptoms"]])
        self.assertIn("Iron & Folic Acid (IFA) tablets", f["interventions"])

    def test_hindi_hinglish_spoken_numbers_and_symptoms(self):
        result = parse_visit_transcript(
            "Suneeta Devi, saat mahine pregnant, BP ek sau pachaas by pachaanve, pairon mein sujan hai, iron goli given",
            language="hi-IN",
            roster=SAMPLE_ROSTER,
        )
        f = result["fields"]
        self.assertEqual(f["beneficiary_name"], "Sunita Devi")
        self.assertEqual(f["gestation_months"], 7)
        self.assertEqual(f["bp_systolic"], 150)
        self.assertEqual(f["bp_diastolic"], 95)
        self.assertIn("swelling_edema", [s["code"] for s in f["symptoms"]])
        self.assertIn("Iron & Folic Acid (IFA) tablets", f["interventions"])

    def test_kannada_script_normal_anc_visit(self):
        result = parse_visit_transcript(
            "ಲಕ್ಷ್ಮಿ ಬಾಯಿ 6 ತಿಂಗಳು ಗರ್ಭಿಣಿ, ಬಿಪಿ 120/80, ಹಿಮೋಗ್ಲೋಬಿನ್ 10.8, ತೂಕ 57 ಕೆಜಿ, ಕಬ್ಬಿಣದ ಮಾತ್ರೆ ನೀಡಲಾಗಿದೆ",
            language="kn-IN",
            roster=SAMPLE_ROSTER,
        )
        f = result["fields"]
        self.assertEqual(f["beneficiary_id"], 2)
        self.assertEqual(f["beneficiary_name"], "Lakshmi Bai")
        self.assertEqual(f["gestation_months"], 6)
        self.assertEqual(f["bp_systolic"], 120)
        self.assertEqual(f["bp_diastolic"], 80)
        self.assertEqual(f["hemoglobin"], 10.8)
        self.assertEqual(f["weight_kg"], 57.0)
        self.assertEqual(f["symptoms"], [])
        self.assertIn("Iron & Folic Acid (IFA) tablets", f["interventions"])

    def test_kanglish_number_words(self):
        norm = normalize_transcript("elu tingalu BP noora ippattu by embattu")
        self.assertIn("7", norm)
        self.assertIn("120", norm)
        self.assertIn("80", norm)

    def test_noisy_asr_single_number_bp_15_extraction(self):
        result = parse_visit_transcript(
            "Anitha Gowda, 5 months pregnant, BP 15, weight 52 kg, iron tablets given",
            language="en-IN",
            roster=SAMPLE_ROSTER,
        )
        f = result["fields"]
        self.assertEqual(f["beneficiary_name"], "Anitha Gowda")
        self.assertEqual(f["bp_systolic"], 15)
        self.assertIsNone(f["bp_diastolic"])
        self.assertEqual(f["weight_kg"], 52.0)

    def test_child_immunization_visit_and_consent(self):
        result = parse_visit_transcript(
            "Aarav Kumar, Pentavalent vaccine and OPV polio drops given, weight 8.6 kg, consent confirmed",
            language="en-IN",
            roster=SAMPLE_ROSTER,
        )
        f = result["fields"]
        self.assertEqual(f["beneficiary_name"], "Aarav Kumar")
        self.assertEqual(f["visit_type"], "Immunization")
        self.assertEqual(f["weight_kg"], 8.6)
        self.assertTrue(f["consent_given"])
        self.assertIn("Pentavalent vaccine", f["interventions"])
        self.assertIn("OPV (Polio) drops", f["interventions"])

    def test_negated_symptoms_ignored(self):
        result = parse_visit_transcript(
            "Lakshmi Bai 6 months pregnant BP 118/76 no swelling no bleeding",
            language="en-IN",
            roster=SAMPLE_ROSTER,
        )
        self.assertEqual(result["fields"]["symptoms"], [])

    def test_fuzzy_match_handles_asr_spelling_error(self):
        ben, score = fuzzy_match_beneficiary("Laxmee Bai checkup BP 120/80", SAMPLE_ROSTER)
        self.assertIsNotNone(ben)
        self.assertEqual(ben["name"], "Lakshmi Bai")
        self.assertGreaterEqual(score, 0.78)


if __name__ == "__main__":
    unittest.main()
