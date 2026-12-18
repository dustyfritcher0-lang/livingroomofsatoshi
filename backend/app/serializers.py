"""Row -> JSON shapes documented in the API blueprint."""

from datetime import datetime, timezone


def _iso(timestamp: float | None) -> str | None:
    if timestamp is None:
        return None
    return datetime.fromtimestamp(timestamp, tz=timezone.utc).isoformat(timespec="seconds")


def bill_to_dict(row) -> dict:
    payload = {
        "id": row["id"],
        "amount": row["amount"],
        "status": row["status"],
        "email": row["email"],
        "bitcoin_payment_address": row["bitcoin_payment_address"],
        "bitcoin_payment_amount": row["bitcoin_payment_amount"],
        "quote_expires_at": _iso(row["quote_expires_at"]),
        "created_at": row["created_at"],
        "paid_at": row["paid_at"],
    }

    if row["kind"] == "bank_transfer":
        payload.update(
            {
                "bsb": row["bsb"],
                "account_number": row["account_number"],
                "description": row["description"] or "",
            }
        )
    else:
        payload.update({"biller": row["biller"], "ref": row["ref"]})

    return payload
