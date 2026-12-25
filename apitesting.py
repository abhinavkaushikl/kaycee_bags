#!/usr/bin/env python3
"""
Tests for smallapi.py.

Standard library only — unittest and urllib, no pytest, no requests.

    python3 apitesting.py                      # against a fresh seeded temp db
    python3 apitesting.py --db path/to/app.db  # against a COPY of a real one
    python3 apitesting.py -v

The database under test is always a temporary copy. Pointing `--db` at a real
file reads its rows and then leaves the original alone — these tests insert,
update and delete, and none of that should land on something you care about.
"""

from __future__ import annotations

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

from connecttodb import connect, execute_many
from smallapi import serve_in_thread

# Set by main() when --db is passed; otherwise each run seeds its own.
SOURCE_DB: Path | None = None

SEED = [
    ("Ada", "US", 120),
    ("Bob", "GB", 0),
    ("Cara", "US", 300),
]


def call(base: str, method: str, path: str, body: dict | None = None) -> tuple[int, object]:
    """One request. Returns (status, parsed body) and never raises on 4xx/5xx.

    urlopen treats an error status as an exception, which would make every
    negative test a try/except. Catching it here keeps the assertions flat.
    """
    data = json.dumps(body).encode() if body is not None else None
    req = Request(f"{base}{path}", data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")

    try:
        with urlopen(req, timeout=10) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except HTTPError as e:
        raw = e.read()
        return e.code, (json.loads(raw) if raw else None)


class SmallApiTest(unittest.TestCase):
    """Each test gets its own server and its own database copy."""

    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.db = Path(self._tmp.name) / "test.db"

        if SOURCE_DB is not None:
            # Work on a copy so the caller's file is never written to.
            shutil.copy(SOURCE_DB, self.db)
        else:
            with connect(self.db) as conn:
                conn.executescript(
                    "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, "
                    "country TEXT NOT NULL, balance INTEGER NOT NULL DEFAULT 0);"
                )
                execute_many(
                    conn, "INSERT INTO customers (name, country, balance) VALUES (?, ?, ?)", SEED
                )

        self.server, self.base = serve_in_thread(self.db)

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self._tmp.cleanup()

    # ---- reads ---------------------------------------------------------- #

    def test_health(self) -> None:
        status, body = call(self.base, "GET", "/health")
        self.assertEqual(status, 200)
        self.assertTrue(body["ok"])
        self.assertGreaterEqual(body["customers"], 1)

    def test_list_returns_all(self) -> None:
        status, body = call(self.base, "GET", "/customers")
        self.assertEqual(status, 200)
        self.assertIsInstance(body, list)
        self.assertGreaterEqual(len(body), 1)
        self.assertEqual(set(body[0]), {"id", "name", "country", "balance"})

    def test_filters_compose(self) -> None:
        status, body = call(self.base, "GET", "/customers?country=US&min_balance=200")
        self.assertEqual(status, 200)
        for row in body:
            self.assertEqual(row["country"], "US")
            self.assertGreaterEqual(row["balance"], 200)

    def test_limit_is_applied(self) -> None:
        status, body = call(self.base, "GET", "/customers?limit=1")
        self.assertEqual(status, 200)
        self.assertEqual(len(body), 1)

    def test_get_one(self) -> None:
        _, listed = call(self.base, "GET", "/customers")
        first = listed[0]["id"]
        status, body = call(self.base, "GET", f"/customers/{first}")
        self.assertEqual(status, 200)
        self.assertEqual(body["id"], first)

    def test_missing_customer_is_404(self) -> None:
        status, body = call(self.base, "GET", "/customers/999999")
        self.assertEqual(status, 404)
        self.assertIn("error", body)

    # ---- writes --------------------------------------------------------- #

    def test_create_then_fetch(self) -> None:
        status, created = call(
            self.base, "POST", "/customers", {"name": "Dara", "country": "IE", "balance": 75}
        )
        self.assertEqual(status, 201)
        self.assertEqual(created["name"], "Dara")
        self.assertEqual(created["balance"], 75)

        status, fetched = call(self.base, "GET", f"/customers/{created['id']}")
        self.assertEqual(status, 200)
        self.assertEqual(fetched, created)

    def test_create_defaults_balance_to_zero(self) -> None:
        status, created = call(self.base, "POST", "/customers", {"name": "Eve", "country": "FR"})
        self.assertEqual(status, 201)
        self.assertEqual(created["balance"], 0)

    def test_patch_updates_only_given_fields(self) -> None:
        _, created = call(
            self.base, "POST", "/customers", {"name": "Finn", "country": "DE", "balance": 10}
        )
        status, patched = call(self.base, "PATCH", f"/customers/{created['id']}", {"balance": 999})
        self.assertEqual(status, 200)
        self.assertEqual(patched["balance"], 999)
        self.assertEqual(patched["name"], "Finn")   # untouched
        self.assertEqual(patched["country"], "DE")  # untouched

    def test_delete_then_gone(self) -> None:
        _, created = call(self.base, "POST", "/customers", {"name": "Gus", "country": "NL"})
        status, _ = call(self.base, "DELETE", f"/customers/{created['id']}")
        self.assertEqual(status, 204)

        status, _ = call(self.base, "GET", f"/customers/{created['id']}")
        self.assertEqual(status, 404)

    def test_delete_missing_is_404(self) -> None:
        status, _ = call(self.base, "DELETE", "/customers/999999")
        self.assertEqual(status, 404)

    # ---- bad input ------------------------------------------------------ #

    def test_create_without_name_is_400(self) -> None:
        status, body = call(self.base, "POST", "/customers", {"country": "US"})
        self.assertEqual(status, 400)
        self.assertIn("name", body["error"])

    def test_rejects_wrong_types(self) -> None:
        for bad in ({"name": "", "country": "US"},
                    {"name": "X", "country": "UNITED STATES"},
                    {"name": "X", "country": "US", "balance": "lots"},
                    {"name": "X", "country": "US", "balance": True}):
            with self.subTest(body=bad):
                status, _ = call(self.base, "POST", "/customers", bad)
                self.assertEqual(status, 400)

    def test_invalid_json_is_400(self) -> None:
        req = Request(f"{self.base}/customers", data=b"{not json", method="POST")
        req.add_header("Content-Type", "application/json")
        try:
            with urlopen(req, timeout=10) as r:
                self.fail(f"expected 400, got {r.status}")
        except HTTPError as e:
            self.assertEqual(e.code, 400)

    def test_patch_with_no_known_fields_is_400(self) -> None:
        _, created = call(self.base, "POST", "/customers", {"name": "Hal", "country": "US"})
        status, _ = call(self.base, "PATCH", f"/customers/{created['id']}", {"nickname": "nope"})
        self.assertEqual(status, 400)

    def test_non_integer_id_is_400(self) -> None:
        status, _ = call(self.base, "GET", "/customers/abc")
        self.assertEqual(status, 400)

    def test_bad_limit_is_400(self) -> None:
        self.assertEqual(call(self.base, "GET", "/customers?limit=0")[0], 400)
        self.assertEqual(call(self.base, "GET", "/customers?limit=huge")[0], 400)

    def test_unknown_route_is_404(self) -> None:
        self.assertEqual(call(self.base, "GET", "/nope")[0], 404)

    def test_wrong_method_is_405(self) -> None:
        self.assertEqual(call(self.base, "DELETE", "/customers")[0], 405)
        self.assertEqual(call(self.base, "POST", "/health", {})[0], 405)

    # ---- the one that matters ------------------------------------------- #

    def test_id_is_not_injectable(self) -> None:
        """A path segment that looks like SQL must not be run as SQL."""
        before = len(call(self.base, "GET", "/customers")[1])

        # Percent-encoded, because urllib refuses to put a raw space in a
        # request line — without this the payload never leaves the client and
        # the test proves nothing about the server.
        for payload in ("1 OR 1=1", "1; DROP TABLE customers;--", "1 UNION SELECT 1,2,3,4"):
            with self.subTest(payload=payload):
                status, _ = call(self.base, "GET", f"/customers/{quote(payload, safe='')}")
                # Rejected as a non-integer id, never reaching SQL.
                self.assertEqual(status, 400)

        status, rows = call(self.base, "GET", "/customers")
        self.assertEqual(status, 200, "table should still exist")
        self.assertEqual(len(rows), before)

    def test_value_is_not_injectable(self) -> None:
        """A hostile value is stored as text, not executed."""
        evil = "Robert'); DROP TABLE customers;--"
        status, created = call(self.base, "POST", "/customers", {"name": evil, "country": "US"})
        self.assertEqual(status, 201)
        self.assertEqual(created["name"], evil)  # stored verbatim

        status, rows = call(self.base, "GET", "/customers")
        self.assertEqual(status, 200, "table should still exist")
        self.assertIn(evil, [r["name"] for r in rows])


def main() -> None:
    global SOURCE_DB
    argv = sys.argv[:]
    if "--db" in argv:
        i = argv.index("--db")
        SOURCE_DB = Path(argv[i + 1]).expanduser().resolve()
        if not SOURCE_DB.exists():
            sys.exit(f"no such database: {SOURCE_DB}")
        del argv[i : i + 2]
        print(f"testing against a temporary COPY of {SOURCE_DB}\n")
    else:
        print("testing against a freshly seeded temporary database\n")

    unittest.main(argv=argv, verbosity=2)


if __name__ == "__main__":
    main()
