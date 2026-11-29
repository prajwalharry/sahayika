"""
SQLite persistence layer for Sahayika.

Stores beneficiaries, confirmed visits, raw transcripts, consent timestamps,
48-hour high-risk follow-ups, and supervisor audit records inside DATA_DIR
(default /code/data in Docker or ./data locally) so records survive restarts.
"""

from __future__ import annotations

import csv
import io
import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional


def get_data_dir() -> Path:
    data_dir = Path(os.environ.get("DATA_DIR", "./data")).resolve()
    data_dir.mkdir(parents=True, exist_ok=True)
    return data_dir


def get_db_path() -> Path:
    return get_data_dir() / "sahayika.db"


def _connect(db_path: Optional[Path] = None) -> sqlite3.Connection:
    path = db_path or get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def init_db(db_path: Optional[Path] = None) -> None:
    """Initialize tables and pre-seed 8 realistic beneficiaries on first boot."""
    conn = _connect(db_path)
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS beneficiaries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                name_local TEXT DEFAULT '',
                category TEXT NOT NULL,
                age_display TEXT NOT NULL,
                ward TEXT NOT NULL,
                gestation_months INTEGER,
                due_visit_type TEXT NOT NULL,
                due_status TEXT NOT NULL,
                due_note TEXT NOT NULL,
                high_risk INTEGER DEFAULT 0,
                next_due_date TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS visits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                beneficiary_id INTEGER,
                beneficiary_name TEXT NOT NULL,
                visit_type TEXT NOT NULL,
                language TEXT NOT NULL,
                raw_transcript TEXT NOT NULL,
                gestation_months INTEGER,
                bp_systolic INTEGER,
                bp_diastolic INTEGER,
                hemoglobin REAL,
                weight_kg REAL,
                symptoms_json TEXT NOT NULL,
                interventions_json TEXT NOT NULL,
                danger_signs_json TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                duration_sec REAL NOT NULL,
                consent_given INTEGER NOT NULL,
                consent_timestamp TEXT,
                edited_fields_json TEXT NOT NULL,
                visit_date TEXT NOT NULL,
                recorded_at TEXT NOT NULL,
                followup_required INTEGER DEFAULT 0,
                followup_due_at TEXT,
                followup_completed INTEGER DEFAULT 0,
                followup_completed_at TEXT,
                audit_status TEXT DEFAULT 'pending',
                audit_notes TEXT DEFAULT '',
                audited_at TEXT,
                FOREIGN KEY (beneficiary_id) REFERENCES beneficiaries (id)
            );
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM beneficiaries").fetchone()[0]
        if count == 0:
            _seed_initial_data(conn)
        conn.commit()
    finally:
        conn.close()


def _seed_initial_data(conn: sqlite3.Connection) -> None:
    """Seed 8 realistic mothers & children plus 3 recent sample visits on first boot."""
    now = _utc_now()
    today = now.strftime("%Y-%m-%d")
    yesterday = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    tomorrow = (now + timedelta(days=1)).strftime("%Y-%m-%d")

    beneficiaries = [
        (
            "Sunita Devi",
            "सुनीता देवी / ಸುನೀತಾ ದೇವಿ",
            "Pregnant Mother",
            "26 yrs · 7 mo pregnant",
            "Ward 3 · North Lane",
            7,
            "ANC",
            "due_today",
            "ANC Checkup #3 · BP & Iron tablets due today",
            0,
            today,
            now.isoformat(),
        ),
        (
            "Kavitha Naik",
            "कविता नायक / ಕವಿತಾ ನಾಯಕ್",
            "Pregnant Mother",
            "29 yrs · 8 mo pregnant",
            "Ward 2 · Temple Road",
            8,
            "ANC",
            "followup_48h",
            "48h High-Risk Follow-Up · Previous BP 148/94",
            1,
            today,
            now.isoformat(),
        ),
        (
            "Lakshmi Bai",
            "लक्ष्मी बाई / ಲಕ್ಷ್ಮಿ ಬಾಯಿ",
            "Pregnant Mother",
            "24 yrs · 6 mo pregnant",
            "Ward 1 · Canal Side",
            6,
            "ANC",
            "due_today",
            "ANC Checkup #2 · Weight, Hb & IFA refill due",
            0,
            today,
            now.isoformat(),
        ),
        (
            "Aarav Kumar",
            "आरव कुमार / ಆರವ್ ಕುಮಾರ್",
            "Child",
            "10 months · S/o Rekha",
            "Ward 2 · Anganwadi East",
            None,
            "Immunization",
            "overdue",
            "Overdue Vaccine · MR-1 & Vitamin A (6 days overdue)",
            0,
            yesterday,
            now.isoformat(),
        ),
        (
            "Meena Kumari",
            "मीना कुमारी / ಮೀನಾ ಕುಮಾರಿ",
            "Postnatal Mother",
            "25 yrs · Day 5 PNC",
            "Ward 4 · School Colony",
            None,
            "PNC",
            "due_today",
            "PNC Home Visit · Mother BP & newborn temperature check",
            0,
            today,
            now.isoformat(),
        ),
        (
            "Anitha Gowda",
            "अनिता गौड़ा / ಅನಿತಾ ಗೌಡ",
            "Pregnant Mother",
            "22 yrs · 5 mo pregnant",
            "Ward 1 · Main Cross",
            5,
            "ANC",
            "due_today",
            "ANC Checkup #2 · Td-2 vaccine & hemoglobin check",
            0,
            today,
            now.isoformat(),
        ),
        (
            "Diya Sharma",
            "दिया शर्मा / ದಿಯಾ ಶರ್ಮಾ",
            "Child",
            "14 months · D/o Priya",
            "Ward 3 · Anganwadi West",
            None,
            "Child Growth",
            "due_today",
            "Monthly Growth & Weight Monitoring · Take-home ration",
            0,
            today,
            now.isoformat(),
        ),
        (
            "Ramesh Baby",
            "रमेश (सविता) / ರಮೇಶ್",
            "Child",
            "3 months · S/o Savita",
            "Ward 4 · Lake Road",
            None,
            "Immunization",
            "due_today",
            "Pentavalent-2 & OPV-2 Immunization due",
            0,
            tomorrow,
            now.isoformat(),
        ),
    ]

    conn.executemany(
        """
        INSERT INTO beneficiaries (
            name, name_local, category, age_display, ward, gestation_months,
            due_visit_type, due_status, due_note, high_risk, next_due_date, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        beneficiaries,
    )

    # Fetch IDs for realistic initial historical visits so Supervisor KPI dashboard is live on boot
    rows = conn.execute("SELECT id, name FROM beneficiaries").fetchall()
    id_map = {r["name"]: r["id"] for r in rows}

    kavitha_time = (now - timedelta(hours=18)).isoformat()
    kavitha_due = (now + timedelta(hours=30)).isoformat()
    meena_time = (now - timedelta(hours=26)).isoformat()
    lakshmi_time = (now - timedelta(hours=4)).isoformat()

    seed_visits = [
        (
            id_map.get("Kavitha Naik"),
            "Kavitha Naik",
            "ANC",
            "kn-IN",
            "Kavitha Naik 8 months pregnant BP 148 by 94 mild headache iron tablets given",
            8,
            148,
            94,
            9.6,
            61.0,
            json.dumps([{"code": "severe_headache", "label": "Severe Headache"}]),
            json.dumps(["Iron & Folic Acid (IFA) tablets"]),
            json.dumps(
                [
                    {
                        "code": "high_bp",
                        "severity": "high",
                        "title": "High Blood Pressure (148/94 mmHg)",
                        "guidance": "BP exceeds safe threshold (140/90). Advise immediate PHC / doctor checkup and schedule 48-hour follow-up.",
                    }
                ]
            ),
            "high",
            19.4,
            1,
            kavitha_time,
            json.dumps([]),
            (now - timedelta(hours=18)).strftime("%Y-%m-%d"),
            kavitha_time,
            1,
            kavitha_due,
            0,
            None,
            "verified",
            "Verified with PHC nurse referral slip.",
            (now - timedelta(hours=12)).isoformat(),
        ),
        (
            id_map.get("Meena Kumari"),
            "Meena Kumari",
            "PNC",
            "hi-IN",
            "Meena Kumari PNC visit BP 118 by 76 weight 52 kg mother and baby normal",
            None,
            118,
            76,
            10.8,
            52.0,
            json.dumps([]),
            json.dumps(["Iron & Folic Acid (IFA) tablets", "Calcium tablets"]),
            json.dumps([]),
            "normal",
            14.2,
            1,
            meena_time,
            json.dumps([]),
            (now - timedelta(hours=26)).strftime("%Y-%m-%d"),
            meena_time,
            0,
            None,
            0,
            None,
            "verified",
            "Accurate voice entry.",
            (now - timedelta(hours=20)).isoformat(),
        ),
        (
            id_map.get("Lakshmi Bai"),
            "Lakshmi Bai",
            "ANC",
            "kn-IN",
            "Lakshmi Bai 6 months pregnant BP 122 by 78 hemoglobin 10.4 iron tablets given",
            6,
            122,
            78,
            10.4,
            56.5,
            json.dumps([]),
            json.dumps(["Iron & Folic Acid (IFA) tablets"]),
            json.dumps([]),
            "normal",
            16.8,
            1,
            lakshmi_time,
            json.dumps([]),
            today,
            lakshmi_time,
            0,
            None,
            0,
            None,
            "pending",
            "",
            None,
        ),
    ]

    conn.executemany(
        """
        INSERT INTO visits (
            beneficiary_id, beneficiary_name, visit_type, language, raw_transcript,
            gestation_months, bp_systolic, bp_diastolic, hemoglobin, weight_kg,
            symptoms_json, interventions_json, danger_signs_json, risk_level,
            duration_sec, consent_given, consent_timestamp, edited_fields_json,
            visit_date, recorded_at, followup_required, followup_due_at,
            followup_completed, followup_completed_at, audit_status, audit_notes, audited_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        seed_visits,
    )


def list_beneficiaries(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    init_db(db_path)
    conn = _connect(db_path)
    try:
        rows = conn.execute(
            """
            SELECT * FROM beneficiaries
            ORDER BY
                CASE due_status
                    WHEN 'followup_48h' THEN 0
                    WHEN 'overdue' THEN 1
                    WHEN 'due_today' THEN 2
                    ELSE 3
                END,
                high_risk DESC,
                id ASC
            """
        ).fetchall()
        result: List[Dict[str, Any]] = []
        for r in rows:
            item = dict(r)
            item["high_risk"] = bool(item["high_risk"])
            result.append(item)
        return result
    finally:
        conn.close()


def create_beneficiary(payload: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    init_db(db_path)
    now = _utc_now()
    today = now.strftime("%Y-%m-%d")
    conn = _connect(db_path)
    try:
        cur = conn.execute(
            """
            INSERT INTO beneficiaries (
                name, name_local, category, age_display, ward, gestation_months,
                due_visit_type, due_status, due_note, high_risk, next_due_date, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["name"].strip(),
                payload.get("name_local", "").strip(),
                payload.get("category", "Pregnant Mother"),
                payload.get("age_display", "25 yrs"),
                payload.get("ward", "Ward 1"),
                payload.get("gestation_months"),
                payload.get("due_visit_type", "ANC"),
                payload.get("due_status", "due_today"),
                payload.get("due_note", "Scheduled home visit"),
                1 if payload.get("high_risk") else 0,
                payload.get("next_due_date") or today,
                now.isoformat(),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM beneficiaries WHERE id = ?", (cur.lastrowid,)).fetchone()
        item = dict(row)
        item["high_risk"] = bool(item["high_risk"])
        return item
    finally:
        conn.close()


def _deserialize_visit(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    d["symptoms"] = json.loads(d.pop("symptoms_json") or "[]")
    d["interventions"] = json.loads(d.pop("interventions_json") or "[]")
    d["danger_signs"] = json.loads(d.pop("danger_signs_json") or "[]")
    d["edited_fields"] = json.loads(d.pop("edited_fields_json") or "[]")
    d["consent_given"] = bool(d["consent_given"])
    d["followup_required"] = bool(d["followup_required"])
    d["followup_completed"] = bool(d["followup_completed"])
    return d


def save_visit(payload: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Save a confirmed visit with consent timestamp and auto-create 48h follow-up if high-risk."""
    init_db(db_path)
    now = _utc_now()
    today = now.strftime("%Y-%m-%d")
    risk_level = payload.get("risk_level", "normal")
    followup_required = 1 if risk_level == "high" else 0
    followup_due_at = (now + timedelta(hours=48)).isoformat() if followup_required else None
    consent_given = 1 if payload.get("consent_given") else 0
    consent_ts = now.isoformat() if consent_given else None

    conn = _connect(db_path)
    try:
        cur = conn.execute(
            """
            INSERT INTO visits (
                beneficiary_id, beneficiary_name, visit_type, language, raw_transcript,
                gestation_months, bp_systolic, bp_diastolic, hemoglobin, weight_kg,
                symptoms_json, interventions_json, danger_signs_json, risk_level,
                duration_sec, consent_given, consent_timestamp, edited_fields_json,
                visit_date, recorded_at, followup_required, followup_due_at,
                followup_completed, followup_completed_at, audit_status, audit_notes, audited_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.get("beneficiary_id"),
                payload.get("beneficiary_name", "Unknown"),
                payload.get("visit_type", "ANC"),
                payload.get("language", "en-IN"),
                payload.get("raw_transcript", ""),
                payload.get("gestation_months"),
                payload.get("bp_systolic"),
                payload.get("bp_diastolic"),
                payload.get("hemoglobin"),
                payload.get("weight_kg"),
                json.dumps(payload.get("symptoms", [])),
                json.dumps(payload.get("interventions", [])),
                json.dumps(payload.get("danger_signs", [])),
                risk_level,
                float(payload.get("duration_sec", 12.0)),
                consent_given,
                consent_ts,
                json.dumps(payload.get("edited_fields", [])),
                payload.get("visit_date") or today,
                now.isoformat(),
                followup_required,
                followup_due_at,
                0,
                None,
                "pending",
                "",
                None,
            ),
        )
        visit_id = cur.lastrowid

        # Update linked beneficiary status on morning due list
        ben_id = payload.get("beneficiary_id")
        if ben_id:
            if followup_required:
                danger_titles = ", ".join(
                    d.get("title", "Danger sign") for d in payload.get("danger_signs", [])
                )
                conn.execute(
                    """
                    UPDATE beneficiaries
                    SET due_status = 'followup_48h',
                        high_risk = 1,
                        due_note = ?,
                        next_due_date = ?
                    WHERE id = ?
                    """,
                    (
                        f"48h High-Risk Follow-Up · {danger_titles or 'Danger sign flagged'}",
                        (now + timedelta(days=2)).strftime("%Y-%m-%d"),
                        ben_id,
                    ),
                )
            else:
                conn.execute(
                    """
                    UPDATE beneficiaries
                    SET due_status = 'completed',
                        due_note = ?
                    WHERE id = ?
                    """,
                    (
                        f"Visited today ({payload.get('visit_type', 'ANC')}) · Consent recorded",
                        ben_id,
                    ),
                )

        conn.commit()
        row = conn.execute("SELECT * FROM visits WHERE id = ?", (visit_id,)).fetchone()
        return _deserialize_visit(row)
    finally:
        conn.close()


def list_visits(
    risk_level: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> List[Dict[str, Any]]:
    init_db(db_path)
    conn = _connect(db_path)
    try:
        if risk_level and risk_level != "all":
            rows = conn.execute(
                "SELECT * FROM visits WHERE risk_level = ? ORDER BY recorded_at DESC, id DESC",
                (risk_level,),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM visits ORDER BY recorded_at DESC, id DESC").fetchall()
        return [_deserialize_visit(r) for r in rows]
    finally:
        conn.close()


def audit_visit(
    visit_id: int,
    status: str,
    notes: str = "",
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    if status not in ("verified", "corrected"):
        raise ValueError("audit status must be 'verified' or 'corrected'")
    now = _utc_now().isoformat()
    conn = _connect(db_path)
    try:
        existing = conn.execute("SELECT id FROM visits WHERE id = ?", (visit_id,)).fetchone()
        if not existing:
            return None
        conn.execute(
            "UPDATE visits SET audit_status = ?, audit_notes = ?, audited_at = ? WHERE id = ?",
            (status, notes.strip(), now, visit_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM visits WHERE id = ?", (visit_id,)).fetchone()
        return _deserialize_visit(row)
    finally:
        conn.close()


def complete_followup(visit_id: int, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    now = _utc_now().isoformat()
    conn = _connect(db_path)
    try:
        existing = conn.execute("SELECT * FROM visits WHERE id = ?", (visit_id,)).fetchone()
        if not existing:
            return None
        conn.execute(
            "UPDATE visits SET followup_completed = 1, followup_completed_at = ? WHERE id = ?",
            (now, visit_id),
        )
        if existing["beneficiary_id"]:
            conn.execute(
                """
                UPDATE beneficiaries
                SET due_status = 'completed',
                    high_risk = 0,
                    due_note = '48h High-Risk Follow-Up completed'
                WHERE id = ?
                """,
                (existing["beneficiary_id"],),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM visits WHERE id = ?", (visit_id,)).fetchone()
        return _deserialize_visit(row)
    finally:
        conn.close()


def get_pilot_metrics(db_path: Optional[Path] = None) -> Dict[str, Any]:
    """
    Calculate the 4 live pilot KPIs directly from persisted visits:
      1. avg_record_seconds (target < 60s)
      2. same_day_pct (target >= 90%)
      3. followup_48h_pct (target >= 80%)
      4. accuracy_pct (target >= 95%)
    """
    visits = list_visits(db_path=db_path)
    total = len(visits)
    if total == 0:
        return {
            "avg_record_seconds": 0.0,
            "same_day_pct": 100.0,
            "followup_48h_pct": 100.0,
            "accuracy_pct": 100.0,
            "counts": {
                "total_visits": 0,
                "high_risk_visits": 0,
                "followups_completed": 0,
                "followups_pending": 0,
                "verified_audits": 0,
                "corrected_audits": 0,
            },
        }

    # 1. Average recording time in seconds
    avg_sec = round(sum(float(v["duration_sec"]) for v in visits) / total, 1)

    # 2. Same-day recording percentage
    same_day_count = 0
    for v in visits:
        recorded_day = str(v["recorded_at"])[:10]
        if v["visit_date"] == recorded_day:
            same_day_count += 1
    same_day_pct = round((same_day_count / total) * 100.0, 1)

    # 3. High-risk 48-hour follow-up completion percentage
    high_risk_visits = [v for v in visits if v["followup_required"]]
    completed_within_48h = 0
    for v in high_risk_visits:
        if v["followup_completed"]:
            completed_within_48h += 1
    if high_risk_visits:
        followup_48h_pct = round((completed_within_48h / len(high_risk_visits)) * 100.0, 1)
    else:
        followup_48h_pct = 100.0

    # 4. Record accuracy percentage (supervisor audits + confirmed-without-edit)
    accurate_count = 0
    verified_audits = 0
    corrected_audits = 0
    for v in visits:
        if v["audit_status"] == "verified":
            verified_audits += 1
            accurate_count += 1
        elif v["audit_status"] == "corrected":
            corrected_audits += 1
        else:
            # Unaudited record: accurate if worker confirmed readback without editing fields
            if not v["edited_fields"]:
                accurate_count += 1
    accuracy_pct = round((accurate_count / total) * 100.0, 1)

    return {
        "avg_record_seconds": avg_sec,
        "same_day_pct": same_day_pct,
        "followup_48h_pct": followup_48h_pct,
        "accuracy_pct": accuracy_pct,
        "counts": {
            "total_visits": total,
            "high_risk_visits": len(high_risk_visits),
            "followups_completed": completed_within_48h,
            "followups_pending": len(high_risk_visits) - completed_within_48h,
            "verified_audits": verified_audits,
            "corrected_audits": corrected_audits,
        },
    }


def export_visits_csv(db_path: Optional[Path] = None) -> str:
    """Export all saved visits as CSV ready for government portal upload."""
    visits = list_visits(db_path=db_path)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Visit ID",
            "Recorded At (UTC)",
            "Visit Date",
            "Beneficiary Name",
            "Visit Type",
            "Language",
            "Gestation (Months)",
            "BP Systolic",
            "BP Diastolic",
            "Hemoglobin (g/dL)",
            "Weight (kg)",
            "Symptoms",
            "Interventions",
            "Risk Level",
            "Danger Signs",
            "Recording Duration (sec)",
            "Consent Confirmed",
            "Consent Timestamp",
            "48h Follow-Up Required",
            "48h Follow-Up Completed",
            "Supervisor Audit Status",
            "Supervisor Audit Notes",
            "Raw Spoken Transcript",
        ]
    )
    for v in visits:
        writer.writerow(
            [
                v["id"],
                v["recorded_at"],
                v["visit_date"],
                v["beneficiary_name"],
                v["visit_type"],
                v["language"],
                v["gestation_months"] if v["gestation_months"] is not None else "",
                v["bp_systolic"] if v["bp_systolic"] is not None else "",
                v["bp_diastolic"] if v["bp_diastolic"] is not None else "",
                v["hemoglobin"] if v["hemoglobin"] is not None else "",
                v["weight_kg"] if v["weight_kg"] is not None else "",
                "; ".join(s["label"] if isinstance(s, dict) else str(s) for s in v["symptoms"]),
                "; ".join(v["interventions"]),
                v["risk_level"],
                "; ".join(d["title"] for d in v["danger_signs"]),
                v["duration_sec"],
                "Yes" if v["consent_given"] else "No",
                v["consent_timestamp"] or "",
                "Yes" if v["followup_required"] else "No",
                "Yes" if v["followup_completed"] else "No",
                v["audit_status"],
                v["audit_notes"],
                v["raw_transcript"],
            ]
        )
    return buf.getvalue()
