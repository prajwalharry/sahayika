"""
Deterministic, zero-API-key multilingual parser for Sahayika.

Parses spoken home-visit transcripts in English, Hindi (Devanagari & Hinglish),
and Kannada (Kannada script & Kanglish) into structured health visit fields.
"""

from __future__ import annotations

import difflib
import re
from typing import Any, Dict, List, Optional, Tuple

# Unicode digit translation tables for Devanagari and Kannada numerals
_INDIC_DIGIT_TABLE = str.maketrans(
    "०१२३४५६७८९೦೧೨೩೪೫೬೭೮೯",
    "01234567890123456789",
)

# Common spoken number words in English, Hindi/Hinglish, and Kannada/Kanglish
_COMPOUND_NUMBERS: List[Tuple[str, str]] = [
    # Hindi / Hinglish compound BP / vital numbers
    (r"\bek\s+sau\s+pach+aas\b", "150"),
    (r"\bek\s+sau\s+saath\b", "160"),
    (r"\bek\s+sau\s+chaalis\b", "140"),
    (r"\bek\s+sau\s+tees\b", "130"),
    (r"\bek\s+sau\s+bees\b", "120"),
    (r"\bek\s+sau\s+das\b", "110"),
    (r"\bएक\s+सौ\s+पचास\b", "150"),
    (r"\bएक\s+सौ\s+चालीस\b", "140"),
    (r"\bएक\s+सौ\s+बीस\b", "120"),
    (r"\bएक\s+सौ\s+दस\b", "110"),
    # Kannada / Kanglish compound BP / vital numbers
    (r"\bnoora\s+aivattu\b", "150"),
    (r"\bnoora\s+nalavattu\b", "140"),
    (r"\bnoora\s+moovattu\b", "130"),
    (r"\bnoora\s+ipp?attu\b", "120"),
    (r"\bnoora\s+hattu\b", "110"),
    (r"ನೂರಾ\s+ಐವತ್ತು", "150"),
    (r"ನೂರಾ\s+ನಲವತ್ತು", "140"),
    (r"ನೂರಾ\s+ಇಪ್ಪತ್ತು", "120"),
    (r"ನೂರಾ\s+ಹತ್ತು", "110"),
    # English compound numbers
    (r"\bone\s+hundred\s+(?:and\s+)?sixty\b", "160"),
    (r"\bone\s+hundred\s+(?:and\s+)?fifty\b", "150"),
    (r"\bone\s+hundred\s+(?:and\s+)?forty\b", "140"),
    (r"\bone\s+hundred\s+(?:and\s+)?thirty\b", "130"),
    (r"\bone\s+hundred\s+(?:and\s+)?twenty\b", "120"),
    (r"\bone\s+hundred\s+(?:and\s+)?ten\b", "110"),
    (r"\bone\s+fifty\b", "150"),
    (r"\bone\s+forty\b", "140"),
    (r"\bone\s+thirty\b", "130"),
    (r"\bone\s+twenty\b", "120"),
    (r"\bninety\s+five\b", "95"),
    (r"\beighty\s+five\b", "85"),
    (r"\bseventy\s+five\b", "75"),
]

_SIMPLE_NUMBER_WORDS: Dict[str, str] = {
    # English
    "one": "1",
    "two": "2",
    "three": "3",
    "four": "4",
    "five": "5",
    "six": "6",
    "seven": "7",
    "eight": "8",
    "nine": "9",
    "ten": "10",
    "eleven": "11",
    "twelve": "12",
    "fifteen": "15",
    "seventy": "70",
    "eighty": "80",
    "ninety": "90",
    "hundred": "100",
    # Hindi / Hinglish
    "ek": "1",
    "do": "2",
    "teen": "3",
    "char": "4",
    "chaar": "4",
    "paanch": "5",
    "panch": "5",
    "chhe": "6",
    "chhah": "6",
    "saat": "7",
    "aath": "8",
    "nau": "9",
    "das": "10",
    "gyarah": "11",
    "barah": "12",
    "pandrah": "15",
    "sattar": "70",
    "assi": "80",
    "pachaasi": "85",
    "nabbe": "90",
    "pachaanve": "95",
    "pachhanve": "95",
    "एक": "1",
    "दो": "2",
    "तीन": "3",
    "चार": "4",
    "पांच": "5",
    "पाँच": "5",
    "छह": "6",
    "सात": "7",
    "आठ": "8",
    "नौ": "9",
    "दस": "10",
    "अस्सी": "80",
    "नब्बे": "90",
    "पचानवे": "95",
    # Kannada / Kanglish
    "ondu": "1",
    "eradu": "2",
    "mooru": "3",
    "muru": "3",
    "naalku": "4",
    "nalku": "4",
    "aidu": "5",
    "aaru": "6",
    "aru": "6",
    "elu": "7",
    "yelu": "7",
    "entu": "8",
    "yentu": "8",
    "ombattu": "9",
    "hattu": "10",
    "eppattu": "70",
    "embattu": "80",
    "tombattu": "90",
    "tombattaidu": "95",
    "ಒಂದು": "1",
    "ಎರಡು": "2",
    "ಮೂರು": "3",
    "ನಾಲ್ಕು": "4",
    "ಐದು": "5",
    "ಆರು": "6",
    "ಏಳು": "7",
    "ಎಂಟು": "8",
    "ಒಂಬತ್ತು": "9",
    "ಹತ್ತು": "10",
    "ಎಂಬತ್ತು": "80",
    "ತೊಂಬತ್ತು": "90",
    "ತೊಂಬತ್ತೈದು": "95",
}

# Phonetic / transliterated alias hints for common Indian beneficiary names
_NAME_SCRIPT_ALIASES: Dict[str, List[str]] = {
    "sunita devi": ["sunita", "suneeta", "sunitha", "सुनीता", "सुनीता देवी", "ಸುನೀತಾ", "ಸುನೀತಾ ದೇವಿ"],
    "lakshmi bai": ["lakshmi", "laxmi", "lakshmi bai", "लक्ष्मी", "लक्ष्मी बाई", "ಲಕ್ಷ್ಮಿ", "ಲಕ್ಷ್ಮಿ ಬಾಯಿ"],
    "kavitha naik": ["kavitha", "kavita", "kavitha naik", "कविता", "कविता नायक", "ಕವಿತಾ", "ಕವಿತಾ ನಾಯಕ್"],
    "meena kumari": ["meena", "mina", "meena kumari", "मीना", "मीना कुमारी", "ಮೀನಾ", "ಮೀನಾ ಕುಮಾರಿ"],
    "aarav kumar": ["aarav", "arav", "aarav kumar", "आरव", "आरव कुमार", "ಆರವ್", "ಆರವ್ ಕುಮಾರ್"],
    "anitha gowda": ["anitha", "anita", "anitha gowda", "अनीता", "अनिता गौड़ा", "ಅನಿತಾ", "ಅನಿತಾ ಗೌಡ"],
    "diya sharma": ["diya", "deeya", "diya sharma", "दिया", "दिया शर्मा", "ದಿಯಾ", "ದಿಯಾ ಶರ್ಮಾ"],
    "ramesh baby": ["ramesh", "savita baby", "ramesh baby", "रमेश", "ರಮೇಶ್"],
}

# Symptom detection rules across English, Hindi/Hinglish, and Kannada/Kanglish
SYMPTOM_PATTERNS: List[Tuple[str, str, List[str]]] = [
    (
        "swelling_edema",
        "Swelling / Edema",
        [
            r"\bswell(?:ing|en)\b",
            r"\bo?edema\b",
            r"\bpuffy\s+(?:feet|face|hands)\b",
            r"\bsujan\b",
            r"\bsoojan\b",
            r"सूजन",
            r"\boota\b",
            r"\bkaal(?:u)?\s+oota\b",
            r"ಊತ",
            r"ಬಾವು",
        ],
    ),
    (
        "bleeding",
        "Vaginal Bleeding",
        [
            r"\bbleed(?:ing|s)?\b",
            r"\bblood\s+loss\b",
            r"\bkhoon\s+(?:bah|aa|ja)\w*",
            r"\braktasra[vw]\b",
            r"रक्तस्राव",
            r"खून\s+(?:बह|आ)",
            r"ರಕ್ತಸ್ರಾವ",
            r"ರಕ್ತ\s+ಬರು",
        ],
    ),
    (
        "blurred_vision",
        "Blurred Vision",
        [
            r"\bblur(?:red|ry)\s+(?:vision|eyes|sight)\b",
            r"\bdhundh?la\b",
            r"धुंधला",
            r"\bkannu\s+manju\b",
            r"ಕಣ್ಣು\s+ಮಂಜು",
            r"ಮಂಜಾಗಿ",
        ],
    ),
    (
        "severe_headache",
        "Severe Headache",
        [
            r"\b(?:severe|bad|heavy|strong)\s+headache\b",
            r"\btez\s+sir\s*dard\b",
            r"तेज\s+सिर\s*दर्द",
            r"सिर\s*दर्द",
            r"\btale\s*novu\b",
            r"ತಲೆ\s*ನೋವು",
        ],
    ),
    (
        "high_fever",
        "High Fever",
        [
            r"\b(?:high\s+)?fever\b",
            r"\btez\s+bukh?aar\b",
            r"\bbukh?ar\b",
            r"बुखार",
            r"\bjwara\b",
            r"ಜ್ವರ",
        ],
    ),
    (
        "reduced_fetal_movement",
        "Reduced Fetal Movement",
        [
            r"\bbaby\s+(?:not|stopped)\s+moving\b",
            r"\breduced\s+(?:fetal|baby)\s+movement\b",
            r"\bno\s+fetal\s+movement\b",
            r"\bbach+a\s+(?:nahi|kam)\s+hil",
            r"ಮಗು\s+ಚಲನೆ\s+(?:ಇಲ್ಲ|ಕಡಿಮೆ)",
        ],
    ),
    (
        "convulsions",
        "Convulsions / Fits",
        [
            r"\bconvulsions?\b",
            r"\bseizures?\b",
            r"\bfits\b",
            r"\bdaure\b",
            r"दौरे",
            r"ಸೆಳೆತ",
        ],
    ),
    (
        "missed_vaccine",
        "Missed / Overdue Vaccine",
        [
            r"\bmissed\s+(?:vaccine|dose|immunization|shot)\b",
            r"\boverdue\s+(?:vaccine|dose|immunization)\b",
            r"\bteeka\s+(?:chhoot|baaki|nahi)\b",
            r"टीका\s+(?:छूट|बाकी)",
            r"\blasike\s+(?:tappide|baaki|illa)\b",
            r"ಲಸಿಕೆ\s+(?:ತಪ್ಪಿದೆ|ಬಾಕಿ)",
        ],
    ),
]

# Interventions (supplements, vaccines, counseling)
INTERVENTION_PATTERNS: List[Tuple[str, List[str]]] = [
    (
        "Iron & Folic Acid (IFA) tablets",
        [
            r"\biron(?:\s+(?:and\s+)?folic\s+acid)?\s*(?:tablets?|pills?|goli(?:ya|yan)?|maatre)?\b",
            r"\bifa\s*(?:tablets?|pills?)?\b",
            r"आयरन",
            r"ಕಬ್ಬಿಣ(?:ದ)?\s*ಮಾತ್ರೆ",
            r"ಐರನ್\s*ಮಾತ್ರೆ",
            r"\biron\s+goli\b",
        ],
    ),
    (
        "Calcium tablets",
        [
            r"\bcalcium\s*(?:tablets?|pills?|goli|maatre)?\b",
            r"कैल्शियम",
            r"ಕ್ಯಾಲ್ಸಿಯಂ",
        ],
    ),
    (
        "Tetanus (Td) vaccine",
        [
            r"\b(?:tt|td|tetanus)\s*(?:vaccine|shot|injection|dose|teeka|lasike)?\b",
            r"टिटनेस",
            r"ಟಿಟಿ\s*ಲಸಿಕೆ",
        ],
    ),
    (
        "Pentavalent vaccine",
        [
            r"\bpenta(?:valent)?(?:\s*[- ]?[123])?\b",
            r"पेंटावैलेंट",
            r"ಪೆಂಟಾವೇಲೆಂಟ್",
        ],
    ),
    (
        "OPV (Polio) drops",
        [
            r"\b(?:opv|polio)(?:\s*[- ]?[0123])?\s*(?:drops?|vaccine|dose)?\b",
            r"पोलियो",
            r"ಪೋಲಿಯೋ",
        ],
    ),
    (
        "MR (Measles-Rubella) vaccine",
        [
            r"\b(?:mr|measles(?:\s*[- ]?rubella)?)(?:\s*[- ]?[12])?\b",
            r"खसरा",
            r"ದಡಾರ",
        ],
    ),
    (
        "BCG vaccine",
        [r"\bbcg\b", r"बीसीजी", r"ಬಿಸಿಜಿ"],
    ),
    (
        "Rotavirus drops",
        [r"\brota(?:virus)?\b", r"रोटावायरस", r"ರೋಟಾವೈರಸ್"],
    ),
    (
        "ORS packets",
        [r"\bors\b", r"ओआरएस", r"ಓಆರ್‌ಎಸ್"],
    ),
    (
        "Vitamin A drops",
        [r"\bvitamin\s*a\b", r"विटामिन\s*ए", r"ವಿಟಮಿನ್\s*ಎ"],
    ),
    (
        "Nutrition & Rest counseling",
        [
            r"\b(?:nutrition|diet|rest|breastfeeding)\s*(?:counsel(?:ing|ling)|advice)\b",
            r"\bposhan\b",
            r"पोषण",
            r"ಪೌಷ್ಟಿಕ",
        ],
    ),
]


def normalize_transcript(transcript: str) -> str:
    """Normalize Indic digits, spoken number words, and punctuation."""
    text = transcript.translate(_INDIC_DIGIT_TABLE).strip()
    lowered = text.lower()

    # Replace compound spoken numbers first (e.g. "ek sau pachaas" -> "150")
    for pattern, digit_str in _COMPOUND_NUMBERS:
        lowered = re.sub(pattern, digit_str, lowered, flags=re.IGNORECASE)

    # Replace standalone simple number words carefully
    def _replace_word(match: re.Match[str]) -> str:
        word = match.group(0).lower()
        return _SIMPLE_NUMBER_WORDS.get(word, match.group(0))

    # Build token pattern matching ASCII words and Devanagari/Kannada tokens
    lowered = re.sub(
        r"(?<!\w)(" + "|".join(re.escape(k) for k in sorted(_SIMPLE_NUMBER_WORDS.keys(), key=len, reverse=True)) + r")(?!\w)",
        _replace_word,
        lowered,
        flags=re.IGNORECASE,
    )
    return lowered


def _extract_blood_pressure(norm_text: str) -> Tuple[Optional[int], Optional[int]]:
    """
    Extract systolic and diastolic blood pressure values.

    Handles:
      - "BP 150/95", "BP 150 by 95", "150 over 95", "BP 150 95"
      - "ಬಿಪಿ 120/80", "बीपी 150/95", "blood pressure 150 by 95"
      - Single-number ASR errors such as "BP 15", "blood pressure 15"
    """
    bp_label = r"(?:bp|b\.p\.|blood\s+pressure|ರಕ್ತದೊತ್ತಡ|ಬಿಪಿ|बीपी|ब्लड\s+प्रेशर)"
    sep = r"(?:\s*/\s*|\s+by\s+|\s+over\s+|\s+on\s+|\s+aur\s+|\s+mattu\s+|\s+ಮತ್ತು\s+|\s+बटा\s+|\s+)"

    # 1. Explicit BP label followed by two numbers
    pair_with_label = re.search(
        rf"{bp_label}\s*(?:is|was|recorded\s+as|at|:|=|है|ಇದೆ)?\s*(\d{{1,3}}){sep}(\d{{2,3}})\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if pair_with_label:
        return int(pair_with_label.group(1)), int(pair_with_label.group(2))

    # 2. Unlabeled "150/95" or "150 by 95" or "150 over 95"
    pair_unlabeled = re.search(
        r"\b(\d{2,3})\s*(?:/|by|over|बटा)\s*(\d{2,3})\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if pair_unlabeled:
        return int(pair_unlabeled.group(1)), int(pair_unlabeled.group(2))

    # 3. Single number right after BP label (e.g., noisy ASR "BP 15" or "blood pressure 15")
    single_bp = re.search(
        rf"{bp_label}\s*(?:is|was|recorded\s+as|at|:|=|है|ಇದೆ)?\s*(\d{{1,3}})\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if single_bp:
        return int(single_bp.group(1)), None

    return None, None


def _extract_hemoglobin(norm_text: str) -> Optional[float]:
    hb_label = r"(?:hb|h\.b\.|hgb|hemoglobin|haemoglobin|ಹಿಮೋಗ್ಲೋಬಿನ್|ಎಚ್‌ಬಿ|हीमोग्लोबिन|एचबी)"
    match = re.search(
        rf"{hb_label}\s*(?:is|was|level|at|:|=|है|ಇದೆ)?\s*(\d{{1,2}}(?:\.\d{{1,2}})?)",
        norm_text,
        flags=re.IGNORECASE,
    )
    if match:
        return float(match.group(1))
    return None


def _extract_weight_kg(norm_text: str) -> Optional[float]:
    # Pattern A: "weight 54", "weight is 54.5 kg", "wajan 52", "ತೂಕ 55", "वजन 54"
    wt_label = r"(?:weight|wt|wajan|vajan|ತೂಕ|वजन)"
    match = re.search(
        rf"{wt_label}\s*(?:is|was|at|:|=|है|ಇದೆ)?\s*(\d{{1,3}}(?:\.\d{{1,2}})?)\s*(?:kg|kilos?|kilograms?|ಕೆಜಿ|किलो)?",
        norm_text,
        flags=re.IGNORECASE,
    )
    if match:
        return float(match.group(1))

    # Pattern B: "54 kg" or "8.5 kilo"
    unit_match = re.search(
        r"\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:kg|kilos?|kilograms?|ಕೆಜಿ|किलो)\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if unit_match:
        return float(unit_match.group(1))
    return None


def _extract_gestation_months(norm_text: str) -> Optional[int]:
    # Months pattern: "7 months", "7 mahine", "7 tingalu", "7 ತಿಂಗಳು", "7 महीने"
    m = re.search(
        r"\b(\d{1,2})\s*(?:months?|mos?\.?|mahin[ae]|maheene|tingal(?:u)?|ತಿಂಗಳು|ತಿಂಗಳ|महीने|माह)\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if m:
        return int(m.group(1))

    # Weeks pattern: "28 weeks" -> convert to approximate months
    w = re.search(
        r"\b(\d{1,2})\s*(?:weeks?|hafte|vaara|ವಾರ|हफ्ते)\b",
        norm_text,
        flags=re.IGNORECASE,
    )
    if w:
        weeks = int(w.group(1))
        if 4 <= weeks <= 44:
            return max(1, round(weeks / 4))
    return None


def _extract_visit_type(norm_text: str, matched_beneficiary: Optional[Dict[str, Any]]) -> str:
    if re.search(
        r"\b(?:immunization|immunisation|vaccin\w*|teeka|tika|lasike|penta\w*|polio|opv|bcg|measles|mr[- ]?[12]|dpt|rota)\b|ಲಸಿಕೆ|टीका",
        norm_text,
        flags=re.IGNORECASE,
    ):
        return "Immunization"
    if re.search(
        r"\b(?:pnc|postnatal|post[- ]?natal|after\s+delivery|newborn|prasava|delivery\s+day)\b|ಪ್ರಸವ|प्रसव",
        norm_text,
        flags=re.IGNORECASE,
    ):
        return "PNC"
    if re.search(
        r"\b(?:child\s+growth|growth\s+check|nutrition\s+check|anganwadi|muac|poshan)\b|ಬೆಳವಣಿಗೆ|पोषण",
        norm_text,
        flags=re.IGNORECASE,
    ):
        return "Child Growth"
    if re.search(
        r"\b(?:anc|pregnant|pregnancy|prenatal|garbh\w*|months?\s+pregnant|mahin[ae]|tingal\w*)\b|ಗರ್ಭಿಣಿ|गर्भवती",
        norm_text,
        flags=re.IGNORECASE,
    ):
        return "ANC"

    if matched_beneficiary and matched_beneficiary.get("due_visit_type"):
        return str(matched_beneficiary["due_visit_type"])
    return "ANC"


def _extract_symptoms(norm_text: str) -> List[Dict[str, str]]:
    found: List[Dict[str, str]] = []
    seen: set[str] = set()
    # Respect explicit negation like "no swelling", "no bleeding", "swelling illa", "sujan nahi"
    for code, label, patterns in SYMPTOM_PATTERNS:
        for pat in patterns:
            for m in re.finditer(pat, norm_text, flags=re.IGNORECASE):
                start = max(0, m.start() - 18)
                end = min(len(norm_text), m.end() + 14)
                prefix = norm_text[start : m.start()]
                suffix = norm_text[m.end() : end]
                if re.search(r"\b(?:no|not|without|nahi|nahin|illa)\s*$", prefix) or re.search(
                    r"^\s*(?:nahi|nahin|illa|ಇಲ್ಲ|नहीं)\b", suffix
                ):
                    continue
                if code not in seen:
                    seen.add(code)
                    found.append({"code": code, "label": label})
                break
    return found


def _extract_interventions(norm_text: str) -> List[str]:
    found: List[str] = []
    for label, patterns in INTERVENTION_PATTERNS:
        for pat in patterns:
            if re.search(pat, norm_text, flags=re.IGNORECASE):
                if label not in found:
                    found.append(label)
                break
    return found


def _extract_consent_flag(norm_text: str) -> bool:
    return bool(
        re.search(
            r"\b(?:consent(?:\s+(?:given|confirmed|ok|taken))?|she\s+agreed|mother\s+agreed|sahamati|oppige)\b|ಸಮ್ಮತಿ|ಒಪ್ಪಿಗೆ|सहमति",
            norm_text,
            flags=re.IGNORECASE,
        )
    )


def _phonetic_norm(text: str) -> str:
    """Normalize common Indian English / transliterated ASR spelling variants."""
    s = text.lower().strip()
    replacements = [
        ("ksh", "x"),
        ("ee", "i"),
        ("oo", "u"),
        ("aa", "a"),
        ("th", "t"),
        ("dh", "d"),
        ("bh", "b"),
        ("kh", "k"),
        ("gh", "g"),
        ("ph", "f"),
        ("w", "v"),
    ]
    for src, dst in replacements:
        s = s.replace(src, dst)
    return s


def fuzzy_match_beneficiary(
    raw_transcript: str,
    roster: List[Dict[str, Any]],
    selected_beneficiary_id: Optional[int] = None,
) -> Tuple[Optional[Dict[str, Any]], float]:
    """
    Fuzzy-match spoken beneficiary name against the stored roster.

    Supports English, transliterated Hinglish/Kanglish, and Devanagari/Kannada
    script aliases so minor ASR typos still link to the right mother or child.
    """
    if not roster:
        return None, 0.0

    selected = next((b for b in roster if b["id"] == selected_beneficiary_id), None)
    lowered = raw_transcript.lower().strip()
    words = re.findall(r"[a-zA-Z\u0900-\u097F\u0C80-\u0CFF]+", lowered)
    # Generate 1-gram and 2-gram windows for fuzzy comparison
    candidates = list(words)
    for i in range(len(words) - 1):
        candidates.append(f"{words[i]} {words[i + 1]}")

    best_ben: Optional[Dict[str, Any]] = None
    best_score = 0.0

    for ben in roster:
        full_name = str(ben["name"]).lower().strip()
        first_name = full_name.split()[0]
        aliases = [full_name, first_name]
        if full_name in _NAME_SCRIPT_ALIASES:
            aliases.extend(_NAME_SCRIPT_ALIASES[full_name])
        if ben.get("name_local"):
            aliases.append(str(ben["name_local"]).lower())

        score = 0.0
        for alias in aliases:
            alias_l = alias.lower().strip()
            if not alias_l:
                continue
            if alias_l in lowered:
                score = max(score, 1.0 if len(alias_l) >= 5 else 0.92)
                continue
            alias_p = _phonetic_norm(alias_l)
            for token in candidates:
                if len(token) < 3:
                    continue
                ratio = max(
                    difflib.SequenceMatcher(None, alias_l, token).ratio(),
                    difflib.SequenceMatcher(None, alias_p, _phonetic_norm(token)).ratio(),
                )
                if ratio > score:
                    score = ratio

        if score > best_score:
            best_score = score
            best_ben = ben

    # If spoken name clearly matches someone (>= 0.78), use them; otherwise keep pre-selected beneficiary
    if best_ben is not None and best_score >= 0.78:
        return best_ben, round(best_score, 2)
    if selected is not None:
        return selected, 1.0
    if best_ben is not None and best_score >= 0.65:
        return best_ben, round(best_score, 2)
    return None, 0.0


def parse_visit_transcript(
    transcript: str,
    language: str = "en-IN",
    roster: Optional[List[Dict[str, Any]]] = None,
    beneficiary_id: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Parse a spoken visit note into structured visit fields.

    Returns a dictionary containing:
      - fields: structured visit form data
      - match_score: beneficiary fuzzy-match score (0.0 to 1.0)
      - parser_engine: "local_deterministic"
    """
    roster = roster or []
    raw = (transcript or "").strip()
    norm = normalize_transcript(raw)

    matched_ben, match_score = fuzzy_match_beneficiary(raw, roster, beneficiary_id)
    bp_sys, bp_dia = _extract_blood_pressure(norm)
    hb = _extract_hemoglobin(norm)
    weight_kg = _extract_weight_kg(norm)
    gestation_months = _extract_gestation_months(norm)
    visit_type = _extract_visit_type(norm, matched_ben)
    symptoms = _extract_symptoms(norm)
    interventions = _extract_interventions(norm)
    consent_mentioned = _extract_consent_flag(norm)

    # Inherit gestation months from beneficiary profile if ANC and not spoken
    if gestation_months is None and matched_ben and matched_ben.get("gestation_months"):
        if visit_type == "ANC":
            gestation_months = int(matched_ben["gestation_months"])

    fields: Dict[str, Any] = {
        "beneficiary_id": matched_ben["id"] if matched_ben else beneficiary_id,
        "beneficiary_name": matched_ben["name"] if matched_ben else "Unmatched Beneficiary",
        "beneficiary_category": matched_ben["category"] if matched_ben else ("Child" if visit_type in ("Immunization", "Child Growth") else "Pregnant Mother"),
        "visit_type": visit_type,
        "gestation_months": gestation_months,
        "bp_systolic": bp_sys,
        "bp_diastolic": bp_dia,
        "hemoglobin": hb,
        "weight_kg": weight_kg,
        "symptoms": symptoms,
        "interventions": interventions,
        "consent_given": consent_mentioned,
        "language": language,
    }

    # Estimate extraction confidence deterministically
    signals = 0
    if matched_ben:
        signals += 2
    if bp_sys is not None:
        signals += 1
    if hb is not None or weight_kg is not None:
        signals += 1
    if symptoms or interventions:
        signals += 1
    confidence = min(0.98, round(0.45 + signals * 0.11, 2)) if raw else 0.0

    return {
        "fields": fields,
        "match_score": match_score,
        "confidence": confidence,
        "parser_engine": "local_deterministic",
    }
