"""SQLite persistence for bills.

Bank transfers and BPAY bills share one table so they also share an id
sequence, matching the blueprint's examples (BPAY bills 1-2, bank transfers
3-4).
"""

import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = os.getenv(
    "DATABASE_PATH",
    str(Path(__file__).resolve().parent.parent / "data" / "app.db"),
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS bills (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    kind                    TEXT    NOT NULL,
    amount                  REAL    NOT NULL,
    status                  TEXT    NOT NULL DEFAULT 'UNPAID',
    email                   TEXT    NOT NULL DEFAULT '',
    bsb                     TEXT,
    account_number          TEXT,
    description             TEXT,
    biller                  TEXT,
    ref                     TEXT,
    bitcoin_payment_address TEXT    NOT NULL,
    bitcoin_payment_amount  REAL    NOT NULL,
    quote_rate              REAL    NOT NULL,
    quote_expires_at        REAL    NOT NULL,
    created_at              TEXT    NOT NULL,
    paid_at                 TEXT
);
CREATE INDEX IF NOT EXISTS idx_bills_kind ON bills (kind, id DESC);
"""


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _connect() -> sqlite3.Connection:
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA journal_mode=WAL")
    return connection


@contextmanager
def get_conn():
    connection = _connect()
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def init_db() -> None:
    with get_conn() as connection:
        connection.executescript(SCHEMA)


def insert_bill(record: dict) -> int:
    record = {"status": "UNPAID", "email": "", "created_at": _now_iso(), **record}
    columns = ", ".join(record)
    placeholders = ", ".join("?" for _ in record)
    with get_conn() as connection:
        cursor = connection.execute(
            f"INSERT INTO bills ({columns}) VALUES ({placeholders})",
            list(record.values()),
        )
        return int(cursor.lastrowid)


def list_bills(kind: str) -> list[sqlite3.Row]:
    with get_conn() as connection:
        return connection.execute(
            "SELECT * FROM bills WHERE kind = ? ORDER BY id DESC", (kind,)
        ).fetchall()


def get_bill(kind: str, bill_id: int) -> sqlite3.Row | None:
    with get_conn() as connection:
        return connection.execute(
            "SELECT * FROM bills WHERE kind = ? AND id = ?", (kind, bill_id)
        ).fetchone()


def update_quote(bill_id: int, rate: float, btc: float, expires: float) -> None:
    with get_conn() as connection:
        connection.execute(
            "UPDATE bills SET quote_rate = ?, bitcoin_payment_amount = ?, quote_expires_at = ? WHERE id = ?",
            (rate, btc, expires, bill_id),
        )


def mark_paid(bill_id: int) -> None:
    with get_conn() as connection:
        connection.execute(
            "UPDATE bills SET status = 'PAID', paid_at = ? WHERE id = ?",
            (_now_iso(), bill_id),
        )


def delete_bill(kind: str, bill_id: int) -> bool:
    with get_conn() as connection:
        cursor = connection.execute(
            "DELETE FROM bills WHERE kind = ? AND id = ?", (kind, bill_id)
        )
        return cursor.rowcount > 0


def count_bills() -> int:
    with get_conn() as connection:
        return int(connection.execute("SELECT COUNT(*) FROM bills").fetchone()[0])


def seed_demo() -> None:
    """Populate a few example bills on a brand new database."""
    if os.getenv("SEED_DEMO", "1") != "1" or count_bills() > 0:
        return

    from . import rates
    from .bitcoin import new_bitcoin_address

    rate = rates.current_rate()["amount"]
    now = datetime.now(timezone.utc)

    samples = [
        {
            "kind": "bpay",
            "amount": 2330.00,
            "status": "PAID",
            "biller": "1818",
            "ref": "3999229",
            "email": "one@example.com,two@example.com",
            "bitcoin_payment_address": new_bitcoin_address(),
            "bitcoin_payment_amount": round(2330.00 / rate, 8),
            "quote_rate": rate,
            "quote_expires_at": now.timestamp(),
            "created_at": now.isoformat(timespec="seconds"),
            "paid_at": now.isoformat(timespec="seconds"),
        },
        {
            "kind": "bank_transfer",
            "amount": 1220.00,
            "status": "PAID",
            "bsb": "306460",
            "account_number": "944733829",
            "description": "Rent",
            "email": "one@example.com",
            "bitcoin_payment_address": new_bitcoin_address(),
            "bitcoin_payment_amount": round(1220.00 / rate, 8),
            "quote_rate": rate,
            "quote_expires_at": now.timestamp(),
            "created_at": now.isoformat(timespec="seconds"),
            "paid_at": now.isoformat(timespec="seconds"),
        },
        {
            "kind": "bpay",
            "amount": 123.45,
            "status": "UNPAID",
            "biller": "23796",
            "ref": "1000023451",
            "email": "",
            "bitcoin_payment_address": new_bitcoin_address(),
            "bitcoin_payment_amount": round(123.45 / rate, 8),
            "quote_rate": rate,
            "quote_expires_at": now.timestamp() + 900,
            "created_at": now.isoformat(timespec="seconds"),
        },
    ]

    for sample in samples:
        insert_bill(sample)
