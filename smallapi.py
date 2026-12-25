#!/usr/bin/env python3
"""
A small JSON API over a SQLite `customers` table.

Standard library only — no Flask, no FastAPI, nothing to install. It reuses the
connection helpers in connecttodb.py, so the same rules apply: every value is
parameterised, reads open read-only, and writes are the only thing that opens
the file read-write.

    python3 smallapi.py                                  # ./app.db on :8000
    python3 smallapi.py --db /path/to/app.db --port 8080

Routes

    GET    /health                 -> {"ok": true, "db": ..., "customers": n}
    GET    /customers              -> [...]   ?country=US&min_balance=100&limit=50
    GET    /customers/{id}         -> {...}   404 if absent
    POST   /customers              -> 201 + {...}, body {name, country, balance}
    PATCH  /customers/{id}         -> 200 + {...}, any subset of those fields
    DELETE /customers/{id}         -> 204, 404 if absent

Anything else is a 404, and a wrong method on a real path is a 405.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from connecttodb import connect, execute, query, query_one

DEFAULT_DB = Path(__file__).resolve().parent / "app.db"

# Only these may be written, and each must survive its check. Anything else in
# the body is ignored rather than trusted.
WRITABLE = {
    "name": lambda v: isinstance(v, str) and v.strip() != "",
    "country": lambda v: isinstance(v, str) and len(v.strip()) in (2, 3),
    "balance": lambda v: isinstance(v, int) and not isinstance(v, bool),
}

SCHEMA = """
CREATE TABLE IF NOT EXISTS customers (
    id      INTEGER PRIMARY KEY,
    name    TEXT    NOT NULL,
    country TEXT    NOT NULL,
    balance INTEGER NOT NULL DEFAULT 0
);
"""


class ApiError(Exception):
    """An error that is the caller's fault, carrying the status to return."""

    def __init__(self, status: HTTPStatus, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def ensure_schema(db_path: Path) -> None:
    """Create the table if the file is new, so the API runs standalone."""
    with connect(db_path) as conn:
        conn.executescript(SCHEMA)


# --------------------------------------------------------------------------- #
# Handlers — each returns (status, payload)
# --------------------------------------------------------------------------- #

def list_customers(db: Path, params: dict[str, list[str]]) -> tuple[HTTPStatus, Any]:
    """Filters are optional and compose. Every one is bound, never formatted."""
    where: list[str] = []
    args: list[Any] = []

    if "country" in params:
        where.append("country = ?")
        args.append(params["country"][0])

    if "min_balance" in params:
        where.append("balance >= ?")
        args.append(_int_param(params["min_balance"][0], "min_balance"))

    limit = _int_param(params.get("limit", ["100"])[0], "limit")
    if not 1 <= limit <= 1000:
        raise ApiError(HTTPStatus.BAD_REQUEST, "limit must be between 1 and 1000")

    sql = "SELECT id, name, country, balance FROM customers"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY id LIMIT ?"
    args.append(limit)

    with connect(db, readonly=True) as conn:
        return HTTPStatus.OK, [dict(r) for r in query(conn, sql, args)]


def get_customer(db: Path, customer_id: int) -> tuple[HTTPStatus, Any]:
    with connect(db, readonly=True) as conn:
        row = query_one(
            conn, "SELECT id, name, country, balance FROM customers WHERE id = ?", (customer_id,)
        )
    if row is None:
        raise ApiError(HTTPStatus.NOT_FOUND, f"no customer with id {customer_id}")
    return HTTPStatus.OK, dict(row)


def create_customer(db: Path, body: dict[str, Any]) -> tuple[HTTPStatus, Any]:
    for field in ("name", "country"):
        if field not in body:
            raise ApiError(HTTPStatus.BAD_REQUEST, f"missing field: {field}")

    values = {"balance": 0}
    for field, ok in WRITABLE.items():
        if field in body:
            if not ok(body[field]):
                raise ApiError(HTTPStatus.BAD_REQUEST, f"invalid value for {field}")
            values[field] = body[field]

    with connect(db) as conn:
        cur = conn.execute(
            "INSERT INTO customers (name, country, balance) VALUES (:name, :country, :balance)",
            values,
        )
        new_id = cur.lastrowid
        row = query_one(
            conn, "SELECT id, name, country, balance FROM customers WHERE id = ?", (new_id,)
        )
    return HTTPStatus.CREATED, dict(row)


def update_customer(db: Path, customer_id: int, body: dict[str, Any]) -> tuple[HTTPStatus, Any]:
    updates = {}
    for field, ok in WRITABLE.items():
        if field in body:
            if not ok(body[field]):
                raise ApiError(HTTPStatus.BAD_REQUEST, f"invalid value for {field}")
            updates[field] = body[field]

    if not updates:
        raise ApiError(HTTPStatus.BAD_REQUEST, "no updatable fields in body")

    # Column names come from WRITABLE, never from the request body, so this
    # cannot be steered by the caller. Values stay bound.
    assignments = ", ".join(f"{col} = :{col}" for col in updates)
    updates["id"] = customer_id

    with connect(db) as conn:
        changed = execute(conn, f"UPDATE customers SET {assignments} WHERE id = :id", updates)
        if changed == 0:
            raise ApiError(HTTPStatus.NOT_FOUND, f"no customer with id {customer_id}")
        row = query_one(
            conn, "SELECT id, name, country, balance FROM customers WHERE id = ?", (customer_id,)
        )
    return HTTPStatus.OK, dict(row)


def delete_customer(db: Path, customer_id: int) -> tuple[HTTPStatus, Any]:
    with connect(db) as conn:
        if execute(conn, "DELETE FROM customers WHERE id = ?", (customer_id,)) == 0:
            raise ApiError(HTTPStatus.NOT_FOUND, f"no customer with id {customer_id}")
    return HTTPStatus.NO_CONTENT, None


def health(db: Path) -> tuple[HTTPStatus, Any]:
    with connect(db, readonly=True) as conn:
        n = query_one(conn, "SELECT COUNT(*) AS n FROM customers")["n"]
    return HTTPStatus.OK, {"ok": True, "db": str(db), "customers": n}


def _int_param(raw: str, name: str) -> int:
    try:
        return int(raw)
    except ValueError:
        raise ApiError(HTTPStatus.BAD_REQUEST, f"{name} must be an integer") from None


# --------------------------------------------------------------------------- #
# HTTP plumbing
# --------------------------------------------------------------------------- #

class Handler(BaseHTTPRequestHandler):
    server_version = "smallapi/1.0"
    protocol_version = "HTTP/1.1"  # so keep-alive and Content-Length behave

    # Set by serve().
    db_path: Path = DEFAULT_DB
    quiet: bool = False

    def do_GET(self) -> None:
        self._dispatch("GET")

    def do_POST(self) -> None:
        self._dispatch("POST")

    def do_PATCH(self) -> None:
        self._dispatch("PATCH")

    def do_DELETE(self) -> None:
        self._dispatch("DELETE")

    def _dispatch(self, method: str) -> None:
        url = urlparse(self.path)
        parts = [p for p in url.path.split("/") if p]
        params = parse_qs(url.query)

        try:
            status, payload = self._route(method, parts, params)
        except ApiError as e:
            status, payload = e.status, {"error": e.message}
        except sqlite3.Error as e:
            # A constraint the caller tripped is their fault; anything else is ours.
            status = HTTPStatus.CONFLICT if isinstance(e, sqlite3.IntegrityError) else HTTPStatus.INTERNAL_SERVER_ERROR
            payload = {"error": f"{type(e).__name__}: {e}"}
        except Exception as e:  # noqa: BLE001 - last line of defence, never leak a traceback
            status, payload = HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(e)}

        self._send(status, payload)

    def _route(self, method: str, parts: list[str], params: dict[str, list[str]]):
        if parts == ["health"]:
            if method != "GET":
                raise ApiError(HTTPStatus.METHOD_NOT_ALLOWED, f"{method} not allowed on /health")
            return health(self.db_path)

        if parts == ["customers"]:
            if method == "GET":
                return list_customers(self.db_path, params)
            if method == "POST":
                return create_customer(self.db_path, self._body())
            raise ApiError(HTTPStatus.METHOD_NOT_ALLOWED, f"{method} not allowed on /customers")

        if len(parts) == 2 and parts[0] == "customers":
            try:
                customer_id = int(parts[1])
            except ValueError:
                raise ApiError(HTTPStatus.BAD_REQUEST, "customer id must be an integer") from None

            if method == "GET":
                return get_customer(self.db_path, customer_id)
            if method == "PATCH":
                return update_customer(self.db_path, customer_id, self._body())
            if method == "DELETE":
                return delete_customer(self.db_path, customer_id)
            raise ApiError(HTTPStatus.METHOD_NOT_ALLOWED, f"{method} not allowed here")

        raise ApiError(HTTPStatus.NOT_FOUND, f"no route for /{'/'.join(parts)}")

    def _body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length == 0:
            raise ApiError(HTTPStatus.BAD_REQUEST, "empty body")
        if length > 1_000_000:
            raise ApiError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "body too large")

        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as e:
            raise ApiError(HTTPStatus.BAD_REQUEST, f"invalid JSON: {e.msg}") from None
        if not isinstance(parsed, dict):
            raise ApiError(HTTPStatus.BAD_REQUEST, "body must be a JSON object")
        return parsed

    def _send(self, status: HTTPStatus, payload: Any) -> None:
        if payload is None or status == HTTPStatus.NO_CONTENT:
            self.send_response(status)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        data = json.dumps(payload, indent=2).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt: str, *args: Any) -> None:
        if not self.quiet:
            super().log_message(fmt, *args)


def serve(db: Path, port: int = 8000, host: str = "127.0.0.1", quiet: bool = False) -> ThreadingHTTPServer:
    """Build a server bound and ready. Caller decides whether to block on it."""
    ensure_schema(db)

    handler = type("BoundHandler", (Handler,), {"db_path": db, "quiet": quiet})
    httpd = ThreadingHTTPServer((host, port), handler)
    httpd.daemon_threads = True
    return httpd


def serve_in_thread(db: Path, quiet: bool = True) -> tuple[ThreadingHTTPServer, str]:
    """Start on an ephemeral port in the background. Returns (server, base_url).

    Port 0 lets the OS pick a free one, so tests never collide with a server
    you already have running.
    """
    httpd = serve(db, port=0, quiet=quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    host, port = httpd.server_address[:2]
    return httpd, f"http://{host}:{port}"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--db", type=Path, default=DEFAULT_DB, help=f"SQLite file (default: {DEFAULT_DB.name})")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--quiet", action="store_true", help="suppress the request log")
    args = ap.parse_args()

    httpd = serve(args.db, args.port, args.host, args.quiet)
    host, port = httpd.server_address[:2]
    print(f"smallapi -> http://{host}:{port}   db={args.db}")
    print("GET /health  GET|POST /customers  GET|PATCH|DELETE /customers/{id}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstopping")
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
