"""
Zero-dependency Python 3.11 HTTP runner for environments without pip/FastAPI.

Uses the exact same app.service, app.parser, app.rules, and app.storage modules
as app/main.py so local previews without Docker run identical Python logic.
"""

from __future__ import annotations

import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from app.service import (
    audit_visit,
    complete_followup,
    create_beneficiary,
    export_visits_csv,
    get_pilot_metrics,
    get_system_settings,
    handle_parse_request,
    handle_save_visit,
    init_db,
    list_beneficiaries,
    list_visits,
    load_local_env,
)


class SahayikaHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        return

    def _send_json(self, status: int, data: object) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        try:
            if path == "/api/health":
                init_db()
                self._send_json(200, {"status": "ok", "service": "sahayika", "settings": get_system_settings()})
            elif path == "/api/settings":
                self._send_json(200, get_system_settings())
            elif path == "/api/beneficiaries":
                self._send_json(200, {"beneficiaries": list_beneficiaries()})
            elif path == "/api/visits":
                risk = qs.get("risk_level", [None])[0]
                self._send_json(200, {"visits": list_visits(risk_level=risk)})
            elif path == "/api/metrics":
                self._send_json(200, get_pilot_metrics())
            elif path == "/api/export/csv":
                csv_data = export_visits_csv().encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/csv; charset=utf-8")
                self.send_header("Content-Disposition", 'attachment; filename="sahayika_visits_export.csv"')
                self.send_header("Content-Length", str(len(csv_data)))
                self.end_headers()
                self.wfile.write(csv_data)
            else:
                self._send_json(404, {"detail": "Not found"})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json()

            if path == "/api/beneficiaries":
                if not str(body.get("name", "")).strip():
                    self._send_json(400, {"detail": "Beneficiary name is required."})
                    return
                self._send_json(201, {"beneficiary": create_beneficiary(body)})
                return

            if path == "/api/parse":
                transcript = str(body.get("transcript", "")).strip()
                if not transcript:
                    self._send_json(400, {"detail": "Transcript cannot be empty."})
                    return
                res = handle_parse_request(
                    transcript=transcript,
                    language=body.get("language", "en-IN"),
                    beneficiary_id=body.get("beneficiary_id"),
                    overrides=body.get("overrides"),
                )
                self._send_json(200, res)
                return

            if path == "/api/visits":
                try:
                    res = handle_save_visit(body)
                    self._send_json(201, res)
                except ValueError as exc:
                    self._send_json(400, {"detail": str(exc)})
                return

            m_audit = re.match(r"^/api/visits/(\d+)/audit$", path)
            if m_audit:
                visit_id = int(m_audit.group(1))
                updated = audit_visit(
                    visit_id=visit_id,
                    status=body.get("status", "verified"),
                    notes=body.get("notes", ""),
                )
                if not updated:
                    self._send_json(404, {"detail": "Visit not found"})
                    return
                self._send_json(200, {"visit": updated, "metrics": get_pilot_metrics()})
                return

            m_fu = re.match(r"^/api/visits/(\d+)/followup$", path)
            if m_fu:
                visit_id = int(m_fu.group(1))
                updated = complete_followup(visit_id=visit_id)
                if not updated:
                    self._send_json(404, {"detail": "Visit not found"})
                    return
                self._send_json(200, {"visit": updated, "metrics": get_pilot_metrics()})
                return

            self._send_json(404, {"detail": "Not found"})
        except ValueError as exc:
            self._send_json(400, {"detail": str(exc)})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})


def run() -> None:
    load_local_env()
    init_db()
    port = int(os.environ.get("PYTHON_BRIDGE_PORT", "8001"))
    server = ThreadingHTTPServer(("127.0.0.1", port), SahayikaHandler)
    print(f"Sahayika Python service listening on http://127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run()
