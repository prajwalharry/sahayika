# Sahayika — Verified Feature & Scope Matrix (`FEATURES.md`)

This document lists exactly what the codebase implements and what it intentionally does **not** do, so pitch decks and demos stay 100% aligned with the code.

## What Sahayika DOES (Verified in Code)

- **Voice-First Home Visit Capture (`app/static/app.js`, `server/gnaniVoice.ts`, `app/service.py`)**:
  - Single-tap 144px microphone button supporting Kannada (`kn-IN`), Hindi (`hi-IN`), and English (`en-IN`):
    - **Gnani AI Vachana mode** (when `GNANI_API_KEY` is configured): captures 16 kHz mono WAV audio and transcribes via `prisma-v3.0` (`POST /api/stt`).
    - **Gemini Live mode** (optional Node gateway when `GEMINI_API_KEY` is configured): streams 16 kHz / 24 kHz PCM audio over `/api/live`.
    - **Zero-Key fallback mode** (when keys are unset): uses browser `SpeechRecognition` / `webkitSpeechRecognition` with zero setup.
  - Live listening state, recording duration timer (seconds), and live transcript display.
  - Built-in **Demo Panel** with 4 one-click realistic simulated voice notes (Kannada normal ANC, Hindi/Hinglish high-risk BP 150/95 + swelling, English noisy BP "15" mishear, and English child vaccination) so the full flow works without a microphone.
- **Morning Due List & Spoken Schedule (`app/storage.py`, `app/static/app.js`)**:
  - Pre-seeds 8 realistic mothers and young children on first boot if the SQLite database is empty.
  - Prioritizes 48-hour high-risk follow-ups and overdue vaccinations at the top of the list.
  - "Read my schedule aloud" button speaks pending home visits using browser `speechSynthesis` with automatic fallback to `en-IN`.
  - Supports registering new beneficiaries via `POST /api/beneficiaries`.
- **Deterministic Zero-Key Multilingual Extraction (`app/parser.py`)**:
  - Works completely without API keys on English, Hindi (Devanagari + Hinglish), and Kannada (Kannada script + Kanglish).
  - Normalizes Devanagari and Kannada Unicode digits plus spoken number words (`saat mahine`, `elu tingalu`, `ek sau pachaas`, `150 by 95`, `BP 15`).
  - Fuzzy-matches spoken beneficiary names against the stored roster.
  - Extracts visit type (`ANC`, `PNC`, `Immunization`, `Child Growth`), gestation months, BP systolic/diastolic, hemoglobin, weight, symptoms (with negation checks), vaccines/supplements, and consent mentions.
- **Plausibility Validator (`app/rules.py`)**:
  - Flags clinically unlikely numbers (`BP systolic < 70 or > 250` such as `BP 15`, `diastolic < 40 or > 160`, inverted BP, `weight < 1 or > 150 kg`, `Hb < 2 or > 22 g/dL`, `gestation < 1 or > 10 months`) as `likely_asr_error` / plausibility warnings.
  - Highlights flagged fields in amber, blocks saving until resolved, speaks a localized re-prompt aloud, and supports single-field voice re-entry or quick correction.
- **Natural Human-Like Voice Readback & Confirmation (`server/gnaniVoice.ts`, `server/geminiTts.ts`, `app/service.py`, `app/static/app.js`)**:
  - Prefers **Gnani AI Vachana** (`timbre-v3.0` with `timbre-v2.5` fallback) via `POST /api/tts` across 6 Indian voice personas (`Shivani`, `Lakshmi`, `Kalpana`, `Shruthi`, `Sneha`, `Manjunath`) whenever `GNANI_API_KEY` is configured; optionally supports Gemini 3.8 TTS (`gemini-3.8-flash-lite-tts`) when `GEMINI_API_KEY` is configured.
  - Includes server-side WAV header normalization, LRU audio caching, instant Stop Voice interruption control, and automatic fallback to browser `speechSynthesis` when running without API keys (`"key not set"`).
  - Reads every extracted field aloud in Kannada, Hindi, or English and asks for confirmation via large tap targets (`Yes, Save Visit` / `No, Re-record`) or voice confirmation (`Yes`/`Haan`/`Howdu` or `No`/`Nahi`/`Illa`).
- **Clinical Danger-Sign Flagging & 48h Follow-Up (`app/rules.py`, `app/storage.py`)**:
  - Configurable environment thresholds (`BP_HIGH_SYSTOLIC=140`, `BP_HIGH_DIASTOLIC=90`, `HB_LOW_THRESHOLD=7.0`) plus symptom flags (swelling/edema, bleeding, blurred vision, severe headache, high fever, reduced fetal movement, convulsions, missed vaccine).
  - Displays a high-contrast crimson alert banner, speaks the danger alert aloud immediately, and automatically schedules a 48-hour follow-up on the Morning Due List when saved.
- **Beneficiary Consent Capture (`app/service.py`, `app/storage.py`)**:
  - Enforces explicit beneficiary consent confirmation before saving and records a UTC `consent_timestamp` on every saved visit.
- **Supervisor / Health Officer Mode (`app/storage.py`, `app/static/app.js`)**:
  - Computes 4 live pilot KPIs from SQLite: average recording time (target `< 60s`), same-day recording percentage (target `>= 90%`), 48-hour high-risk follow-up completion percentage (target `>= 80%`), and record accuracy percentage (target `>= 95%`).
  - Displays each visit alongside its raw spoken transcript, lets supervisors mark records `Verified` or `Corrected` (updating accuracy live), mark 48-hour follow-ups completed, filter by risk level, and export all visits as CSV (`GET /api/export/csv`).
- **Zero-Key Optional AI Handling (`app/service.py`)**:
  - Reports `"key not set"` cleanly in the Settings panel when `GNANI_API_KEY`, `GEMINI_API_KEY`, or `SPEECH_API_KEY` are absent without crashing.
- **SQLite Persistence (`app/storage.py`, `docker-compose.yml`)**:
  - Persists all beneficiaries, visits, transcripts, consent timestamps, follow-ups, and supervisor audits in `DATA_DIR/sahayika.db` (`/code/data` mounted to `./data`).

---

## What Sahayika Does NOT Do (Explicit Limits)

- **Does NOT diagnose medical conditions or prescribe treatment**: Only records structured field notes and flags predefined clinical warning thresholds for referral to a qualified doctor or PHC.
- **Does NOT connect to live government portals**: No direct integration with RCH, ANMOL, Poshan Tracker, Co-WIN, or ABDM. CSV export is provided for manual upload workflows.
- **Does NOT include cloud speech-to-text or LLM keys out of the box**: Speech recognition relies on the client browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), whose availability and offline/Kannada/Hindi voice quality depend on the browser and OS (best on Chrome/Edge).
- **Does NOT store raw audio `.wav`/`.mp3` files**: Stores the raw spoken text transcript alongside structured fields and recording duration to stay lightweight on budget Android phones.
- **Does NOT implement multi-user authentication / RBAC**: Prototype uses a single-tap role toggle between ASHA Field Worker and Supervisor / Health Officer modes for rapid hackathon demonstration.
