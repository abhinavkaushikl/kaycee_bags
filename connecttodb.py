#!/usr/bin/env python3
"""
SQLite access for the KAYCEI catalogue.

Run it directly:

    python3 connecttodb.py --init                 # build kaycei.db from catalog.json
    python3 connecttodb.py --tables               # what's in there
    python3 connecttodb.py --sql "SELECT sku, name FROM products LIMIT 5"
    python3 connecttodb.py --line puffer          # parameterised example
    python3 connecttodb.py --grade reshoot --csv  # pipe into anything

Or import it:

    from connecttodb import connect, query

    with connect() as conn:
        for row in query(conn, "SELECT * FROM products WHERE line = ?", ("puffer",)):
            print(row["sku"], row["name"])
"""

from __future__ import annotations

import argparse
import csv
import json
import sqlite3
import sys
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Generator, Iterable, Sequence

ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "kaycei.db"
CATALOG = ROOT / "Bag_catalog_pictures" / "catalog.json"


# --------------------------------------------------------------------------- #
# Connecting
# --------------------------------------------------------------------------- #

@contextmanager
def connect(db_path: Path | str = DB_PATH, *, readonly: bool = False) -> Generator[sqlite3.Connection, None, None]:
    """Open a connection with the settings you almost always want.

    Commits on a clean exit, rolls back if the block raises, and closes either
    way. Three things are set that sqlite3 does not give you by default:

    * ``row_factory`` so rows come back indexable by column name, not position.
    * ``PRAGMA foreign_keys`` — SQLite ships with FK enforcement **off**, and it
      is per-connection, so it has to be set every time or the constraints in
      your schema are decoration.
    * WAL journalling, so a reader doesn't block a writer.
    """
    if readonly:
        # URI form is the only way to get a genuinely read-only handle.
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    else:
        conn = sqlite3.connect(db_path)

    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    if not readonly:
        conn.execute("PRAGMA journal_mode = WAL")

    try:
        yield conn
        if not readonly:
            conn.commit()
    except Exception:
        if not readonly:
            conn.rollback()
        raise
    finally:
        conn.close()


# --------------------------------------------------------------------------- #
# Querying
# --------------------------------------------------------------------------- #

def query(
    conn: sqlite3.Connection,
    sql: str,
    params: Sequence[Any] | dict[str, Any] = (),
) -> list[sqlite3.Row]:
    """Run a SELECT and return every row.

    ``params`` is passed to SQLite separately from the SQL — never formatted
    into it. That is what stops a value like ``Robert'); DROP TABLE products;--``
    from being read as SQL, and it lets SQLite reuse the prepared statement.
    """
    return conn.execute(sql, params).fetchall()


def query_one(
    conn: sqlite3.Connection,
    sql: str,
    params: Sequence[Any] | dict[str, Any] = (),
) -> sqlite3.Row | None:
    """Run a SELECT and return the first row, or None."""
    return conn.execute(sql, params).fetchone()


def execute(
    conn: sqlite3.Connection,
    sql: str,
    params: Sequence[Any] | dict[str, Any] = (),
) -> int:
    """Run an INSERT/UPDATE/DELETE. Returns the number of rows affected."""
    return conn.execute(sql, params).rowcount


def execute_many(conn: sqlite3.Connection, sql: str, rows: Iterable[Sequence[Any]]) -> int:
    """Run one statement over many parameter sets, in a single transaction."""
    return conn.executemany(sql, rows).rowcount


# --------------------------------------------------------------------------- #
# Schema + seed
# --------------------------------------------------------------------------- #

SCHEMA = """
CREATE TABLE IF NOT EXISTS products (
    sku              TEXT PRIMARY KEY,
    name             TEXT    NOT NULL,
    slug             TEXT    NOT NULL UNIQUE,
    line             TEXT    NOT NULL,
    colour           TEXT    NOT NULL,
    shot_type        TEXT    NOT NULL,
    accent_hex       TEXT,
    resolution_grade TEXT    NOT NULL
                     CHECK (resolution_grade IN ('production', 'web-ok', 'reshoot')),
    cutout_master    TEXT,
    source_file      TEXT
);

CREATE TABLE IF NOT EXISTS images (
    id       INTEGER PRIMARY KEY,
    sku      TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
    path     TEXT NOT NULL,
    -- white / studio / tint / lifestyle, taken from the path
    treatment TEXT NOT NULL,
    format   TEXT NOT NULL,
    UNIQUE (sku, path)
);

CREATE INDEX IF NOT EXISTS idx_products_line  ON products(line);
CREATE INDEX IF NOT EXISTS idx_products_grade ON products(resolution_grade);
CREATE INDEX IF NOT EXISTS idx_images_sku     ON images(sku);
"""


def init_db(db_path: Path = DB_PATH, catalog: Path = CATALOG) -> tuple[int, int]:
    """Create the schema and load it from catalog.json. Returns (products, images)."""
    if not catalog.exists():
        sys.exit(f"catalogue not found: {catalog}")

    data = json.loads(catalog.read_text())
    products = data.get("products", [])

    with connect(db_path) as conn:
        conn.executescript(SCHEMA)

        # Upsert, so re-running after a catalogue rebuild refreshes rather than
        # failing on the primary key.
        execute_many(
            conn,
            """
            INSERT INTO products
                (sku, name, slug, line, colour, shot_type,
                 accent_hex, resolution_grade, cutout_master, source_file)
            VALUES (:sku, :name, :slug, :line, :colour, :shotType,
                    :accentHex, :resolutionGrade, :cutoutMaster, :sourceFile)
            ON CONFLICT(sku) DO UPDATE SET
                name             = excluded.name,
                colour           = excluded.colour,
                resolution_grade = excluded.resolution_grade
            """,
            [
                {
                    "sku": p["sku"],
                    "name": p["name"],
                    "slug": p["slug"],
                    "line": p["line"],
                    "colour": p["colour"],
                    "shotType": p["shotType"],
                    "accentHex": p.get("accentHex"),
                    "resolutionGrade": p["resolutionGrade"],
                    "cutoutMaster": p.get("cutoutMaster"),
                    "sourceFile": p.get("sourceFile"),
                }
                for p in products
            ],
        )

        image_rows = [
            (p["sku"], path, path.split("/")[1] if "/" in path else "unknown", path.rsplit(".", 1)[-1])
            for p in products
            for path in p.get("images", [])
        ]
        execute_many(
            conn,
            "INSERT OR IGNORE INTO images (sku, path, treatment, format) VALUES (?, ?, ?, ?)",
            image_rows,
        )

        n_products = query_one(conn, "SELECT COUNT(*) AS n FROM products")["n"]
        n_images = query_one(conn, "SELECT COUNT(*) AS n FROM images")["n"]

    return n_products, n_images


# --------------------------------------------------------------------------- #
# Output
# --------------------------------------------------------------------------- #

def print_table(rows: list[sqlite3.Row]) -> None:
    """Aligned columns, which is all a quick look at a result set needs."""
    if not rows:
        print("(no rows)")
        return

    cols = rows[0].keys()
    widths = [
        max(len(c), max(len(_fmt(r[c])) for r in rows))
        for c in cols
    ]

    print("  ".join(c.upper().ljust(w) for c, w in zip(cols, widths)))
    print("  ".join("-" * w for w in widths))
    for r in rows:
        print("  ".join(_fmt(r[c]).ljust(w) for c, w in zip(cols, widths)))
    print(f"\n{len(rows)} row{'s' if len(rows) != 1 else ''}")


def print_csv(rows: list[sqlite3.Row]) -> None:
    if not rows:
        return
    w = csv.writer(sys.stdout)
    w.writerow(rows[0].keys())
    w.writerows([tuple(r) for r in rows])


def _fmt(value: Any) -> str:
    return "" if value is None else str(value)


# --------------------------------------------------------------------------- #
# CLI
# --------------------------------------------------------------------------- #

def main() -> None:
    ap = argparse.ArgumentParser(
        description="Connect to the KAYCEI SQLite database and run a query.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    ap.add_argument("--db", type=Path, default=DB_PATH, help=f"database file (default: {DB_PATH.name})")
    ap.add_argument("--init", action="store_true", help="create the schema and load catalog.json")
    ap.add_argument("--tables", action="store_true", help="list tables and row counts")
    ap.add_argument("--sql", help="run an arbitrary SQL statement")
    ap.add_argument("--line", help="products in one line, e.g. puffer / fungoofun / home")
    ap.add_argument("--grade", help="products at one resolution grade")
    ap.add_argument("--csv", action="store_true", help="emit CSV instead of a table")
    ap.add_argument("--write", action="store_true",
                    help="open read-write (needed for INSERT/UPDATE/DELETE/DDL). "
                         "Without it --sql is read-only, so a stray statement cannot "
                         "modify the file or its journal mode.")
    ap.add_argument("--schema", action="store_true", help="print the CREATE statements")
    args = ap.parse_args()

    if args.init:
        n_products, n_images = init_db(args.db)
        print(f"{args.db.name}: {n_products} products, {n_images} images")
        return

    if not args.db.exists():
        sys.exit(f"{args.db} does not exist — run: python3 {Path(__file__).name} --init")

    show = print_csv if args.csv else print_table

    with connect(args.db, readonly=not args.write) as conn:
        if args.tables:
            tables = query(
                conn,
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
            )
            for t in tables:
                # The table name comes from sqlite_master, not from user input,
                # so interpolating it here is safe — an identifier cannot be
                # parameterised, and quoting guards against odd names.
                n = query_one(conn, f'SELECT COUNT(*) AS n FROM "{t["name"]}"')["n"]
                print(f'{t["name"]:<12} {n:>6} rows')
            return

        if args.schema:
            for row in query(
                conn,
                "SELECT type, name, sql FROM sqlite_master "
                "WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type, name",
            ):
                print(f"-- {row['type']}: {row['name']}")
                print(row["sql"].strip() + ";\n")
            return

        if args.line:
            show(query(
                conn,
                """
                SELECT sku, name, colour, resolution_grade,
                       (SELECT COUNT(*) FROM images i WHERE i.sku = p.sku) AS images
                FROM products p
                WHERE line = ?
                ORDER BY sku
                """,
                (args.line,),
            ))
            return

        if args.grade:
            show(query(
                conn,
                "SELECT sku, name, line, colour FROM products WHERE resolution_grade = ? ORDER BY sku",
                (args.grade,),
            ))
            return

        if args.sql:
            cur = conn.execute(args.sql)
            rows = cur.fetchall()
            if rows:
                show(rows)
            else:
                print(f"{cur.rowcount} row(s) affected" if cur.rowcount >= 0 else "(no rows)")
            return

        # Nothing asked for: a useful default.
        show(query(
            conn,
            """
            SELECT line,
                   COUNT(*) AS products,
                   SUM(resolution_grade = 'production') AS production,
                   SUM(resolution_grade = 'web-ok')     AS web_ok,
                   SUM(resolution_grade = 'reshoot')    AS reshoot
            FROM products
            GROUP BY line
            ORDER BY products DESC
            """,
        ))


if __name__ == "__main__":
    main()
