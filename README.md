# Sahayika — Voice-First Field Assistant for ASHA & Anganwadi Workers

**Sahayika** ("helper") is a voice-first health visit prototype built for the **Wispr × Scaler "Build for Bharat" Hackathon** (*Theme: Everyday access for all*).

India's frontline ASHA and Anganwadi workers spend hours copying home-visit details from memory into paper registers and English-only portals. With Sahayika, a worker checks her morning due list, taps one large microphone button right after a home visit, and speaks a 5-second note in **Kannada, Hindi, or English**. Sahayika extracts structured visit fields, catches unlikely speech-recognition numbers (such as BP recorded as `15` instead of `150`), reads every value back aloud for confirmation, captures beneficiary consent, flags pregnancy or child-health danger signs while she is still at the home, and tracks live pilot KPIs for supervisors.

> **Disclaimer:** Prototype. Records and flags only — does not diagnose, does not replace a doctor, and is not connected to official government systems.

---

## Quick Start (Zero `.env`, Zero API Keys)

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Chrome or Edge (mobile or desktop).

- No `.env` file is required — every setting in `docker-compose.yml` uses `${VAR:-default}` substitution.
- No external API keys are required — speech input uses the browser Web Speech API (plus a built-in **Simulated Voice Notes** Demo Panel), text-to-speech uses browser `speechSynthesis`, and multilingual parsing runs locally in Python.
- Data persists across container restarts in `./data` mounted to `/code/data`.

To verify persistence across restarts:

```bash
docker compose down
docker compose up
```

---

## Environment Variables

See `.env.example` for every supported setting:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | Exposed host port mapped to container port `3000` |
| `DATA_DIR` | `/code/data` | SQLite persistence directory (mounted from `./data`) |
| `DEFAULT_LANGUAGE` | `en-IN` | Initial UI & speech locale (`kn-IN`, `hi-IN`, `en-IN`) |
| `BP_HIGH_SYSTOLIC` | `140` | Systolic BP threshold (mmHg) triggering high-risk danger flag |
| `BP_HIGH_DIASTOLIC` | `90` | Diastolic BP threshold (mmHg) triggering high-risk danger flag |
| `HB_LOW_THRESHOLD` | `7.0` | Hemoglobin threshold (g/dL) triggering severe-anemia danger flag |
| `GNANI_API_KEY` | *(empty)* | Optional Gnani AI Vachana API key (`vach_...`) for Indian multilingual Prisma v3.0 STT + Timbre v3.0 TTS. When unset, Settings displays `"key not set"` |
| `VACHANA_API_KEY` | *(empty)* | Optional alias for `GNANI_API_KEY` |
| `GEMINI_API_KEY` | *(empty)* | Optional Gemini API key (`gemini-3.8-live` / `gemini-3.8-flash-lite-tts`). When unset, Settings displays `"key not set"` and uses the built-in parser |
| `SPEECH_API_KEY` | *(empty)* | Optional speech key (also accepts a `vach_`-prefixed Gnani key). When unset, Settings displays `"key not set"` |
| `PYTHON_BRIDGE_PORT` | `8001` | Optional local Python bridge port when running the Node/TS dev server (`npm run dev`) |
| `PYTHON_BIN` | *(auto)* | Optional Python binary override for the Node/TS dev server (`python` on Windows, `python3` on Linux/macOS) |

---

## Architecture

Single-container Python 3.11 + FastAPI service serving both REST endpoints and a zero-build vanilla HTML/CSS/JS frontend on port `3000`:

```text
app/
  main.py          FastAPI app, Pydantic models, static file server (port 3000)
  parser.py        Deterministic zero-key multilingual parser (EN / HI / Hinglish / KN / Kanglish)
                   with Indic digit normalization, spoken number-word conversion & fuzzy name match
  rules.py         Plausibility Validator (catches BP=15, inverted BP, extreme weight/Hb)
                   + Clinical Danger-Sign Rule Engine + localized readback script generator
  storage.py       SQLite persistence (/code/data/sahayika.db), 8 pre-seeded beneficiaries,
                   48h follow-ups, supervisor audits, 4 pilot KPI queries, CSV export
  service.py       Shared request orchestration & optional API key status checks
  static/          Plain HTML, CSS, and vanilla JS mobile-first UI (no build step)
tests/
  test_parser.py   Multilingual parsing, number words, fuzzy matching tests
  test_rules.py    Plausibility rejection (BP=15), danger signs, env thresholds tests
  test_storage.py  Persistence, 48h follow-ups, supervisor audit & KPI tests
```

### Extraction, Plausibility & Risk Engine

1. **Multilingual Parser (`app/parser.py`)**: Normalizes Devanagari (`०-९`) and Kannada (`೦-೯`) numerals plus spoken number words (`saat mahine`, `elu tingalu`, `ek sau pachaas`, `noora ippattu`), fuzzy-matches spoken beneficiary names against the stored SQLite roster, and extracts visit type, gestation months, BP, hemoglobin, weight, symptoms (respecting negation like `"no swelling"`), vaccines/supplements, and spoken consent cues.
2. **Plausibility Validator (`app/rules.py`)**: Checks extracted numbers against realistic human bounds (`systolic 70–250`, `diastolic 40–160`, `weight 1–150 kg`, `Hb 2–22 g/dL`). Implausible values (like `BP 15`) are flagged as `likely_asr_error`, block saving, speak a localized re-prompt aloud, and allow single-field voice re-entry or quick correction.
3. **Danger-Sign Rule Engine (`app/rules.py`)**: Evaluates validated vitals against configurable thresholds (`BP >= 140/90`, `Hb < 7.0`) plus pregnancy/child danger symptoms (swelling/edema, bleeding, blurred vision, severe headache, high fever, reduced fetal movement, convulsions, missed vaccine). High-risk visits display a high-contrast crimson banner, speak an immediate alert aloud, and automatically schedule a 48-hour follow-up on the Morning Due List.

---

## API Endpoints

- `GET /api/health` — Health & configuration check
- `GET /api/settings` — Clinical thresholds & optional API key status (`"key not set"`)
- `GET /api/beneficiaries` — Morning due list ordered by 48h follow-up & overdue priority
- `POST /api/beneficiaries` — Register a new mother or child
- `POST /api/parse` — Parse spoken transcript -> `{fields, plausibility_warnings, danger_signs, risk_level, readback_text, confidence}`
- `POST /api/visits` — Save confirmed visit with consent timestamp & auto-schedule 48h follow-up
- `GET /api/visits?risk_level=...` — List saved visits (filterable by `all`, `high`, `moderate`, `normal`)
- `POST /api/visits/{id}/audit` — Supervisor marks visit as `verified` or `corrected`
- `POST /api/visits/{id}/followup` — Mark 48-hour high-risk follow-up completed
- `GET /api/metrics` — Live 4 pilot KPIs (`avg_record_seconds`, `same_day_pct`, `followup_48h_pct`, `accuracy_pct`)
- `GET /api/export/csv` — Download visits as CSV for manual government portal upload
- `POST /api/tts` — Server-side natural Indian human voice synthesis preferring **Gnani AI Vachana** (`timbre-v3.0` with `timbre-v2.5` fallback) when `GNANI_API_KEY` is configured, else Gemini 3.8 TTS; returns HTTP 503 `"key not set"` when no voice key is configured (frontend automatically runs in Zero-Key browser `speechSynthesis` mode when no voice key is set)
- `POST /api/stt` — Server-side multilingual Indian Speech-to-Text via **Gnani AI Vachana Prisma v3.0** (`prisma-v3.0`, Kannada/Hindi/English WAV transcription)
- `GET /api/live/status` & `GET /api/tts/status` — Active voice provider status and selectable Indian voice personas (`Shivani`, `Lakshmi`, `Kalpana`, `Shruthi`, `Sneha`, `Manjunath`)

---

## 5-Step Judge Demo Script

1. **Morning Due List & Schedule Readback**: Open `http://localhost:3000`. Click **"Read my schedule aloud"** to hear today's prioritized home visits, and toggle the language switcher (`ಕನ್ನಡ` / `हिन्दी` / `English`).
2. **Kannada Normal ANC Visit**: In the **Demo Panel**, tap **"1. Normal ANC Visit (Kannada)"**. Observe Kannada parsing (`Lakshmi Bai`, `BP 120/80`, `Hb 10.8`, `57 kg`, `Iron tablets`) and Kannada voice readback. Confirm consent and tap **"Yes, Save Visit"**.
3. **Noisy Village Mishear (`BP 15`)**: Tap **"3. Noisy Mishear: BP 15"**. Observe the amber plausibility alert highlighting Blood Pressure with spoken re-prompt (*"Blood pressure 15 looks unlikely..."*) and Save disabled until corrected. Update BP to `124/82` (or re-speak by voice) to clear the warning.
4. **High-Risk Pregnancy Alert (`BP 150/95 + Swelling`)**: Tap **"2. High-Risk BP 150/95 + Swelling (Hindi)"**. Observe the crimson Danger-Sign Alert Banner speaking an immediate warning aloud. Confirm consent and tap **"Yes, Save Visit"** — Sunita Devi moves to the top of the Morning Due List as a **48h High-Risk Follow-Up**.
5. **Supervisor KPI Dashboard & Audit**: Tap **"Supervisor Mode"** in the top bar. Review the 4 live pilot KPIs, inspect each visit alongside its raw spoken transcript, click **"Mark Verified"** or **"Complete 48h Follow-Up"** to watch the KPIs update live, click **"Export CSV"**, and open **"Settings & AI"** to verify optional API keys cleanly display `"key not set"`.

---

## Running Tests

```bash
pytest -v
# or using Python standard library unittest:
python3 -m unittest discover -s tests -v
```

---

## Known Limits

- **No clinical diagnosis**: Sahayika records notes and flags rule-based danger signs only; clinical decisions belong to qualified doctors and nurses.
- **No government portal integration**: Not connected to RCH, ANMOL, Poshan Tracker, or ABDM. Supervisors export CSV for manual upload.
- **Browser Web Speech API dependency**: Live microphone recognition (`SpeechRecognition` / `webkitSpeechRecognition`) works best in Chrome/Edge on Android and desktop over `localhost` or HTTPS; Firefox/Safari support varies. The **Demo Panel** provides 4 realistic simulated voice notes so every flow works even without a microphone.
- **Local deterministic parser scope**: Built-in regex + fuzzy matcher handles common ASHA/Anganwadi ANC, PNC, Immunization, and Child Growth phrases in Kannada, Hindi, and English, rather than arbitrary free-form medical dictation.
