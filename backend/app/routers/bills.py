"""Bill endpoints: bank transfers and BPAY bills.

Both kinds behave the same way: POST creates a bill and quotes a bitcoin amount
valid for 15 minutes, GET refreshes an expired quote, and the status becomes
PAID once the bitcoin payment arrives (simulated here through /pay).
"""

import re
import time

from fastapi import APIRouter, Body, Depends, HTTPException, status

from .. import bsb as bsb_data
from .. import db, rates
from ..auth import require_auth
from ..bitcoin import new_bitcoin_address
from ..errors import ApiValidationError
from ..serializers import bill_to_dict

router = APIRouter(tags=["Bills"])

QUOTE_TTL_SECONDS = 15 * 60
MAX_AMOUNT = 1_000_000

KINDS = ("bank_transfer", "bpay")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ACCOUNT_RE = re.compile(r"^\d{5,10}$")
BILLER_RE = re.compile(r"^\d{3,6}$")
REFERENCE_RE = re.compile(r"^\d{3,20}$")


# --------------------------------------------------------------------------- #
# validation helpers
# --------------------------------------------------------------------------- #
def _digits(value) -> str:
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return str(value if value is not None else "").strip()


def _validate_amount(value):
    try:
        amount = round(float(value), 2)
    except (TypeError, ValueError):
        return None, "Amount must be a number."
    if amount <= 0:
        return None, "Amount must be greater than zero."
    if amount > MAX_AMOUNT:
        return None, f"Amount must be no more than {MAX_AMOUNT:,.0f} AUD."
    return amount, None


def _validate_email(value):
    raw = str(value or "").strip()
    if not raw:
        return "", None
    addresses = [address.strip() for address in raw.split(",") if address.strip()]
    for address in addresses:
        if not EMAIL_RE.match(address):
            return None, f"'{address}' is not a valid email address."
    return ",".join(addresses), None


def _quote(amount: float):
    rate = rates.current_rate()["amount"]
    return rate, round(amount / rate, 8), time.time() + QUOTE_TTL_SECONDS


def _require_kind(kind: str) -> None:
    if kind not in KINDS:
        raise HTTPException(status_code=404, detail="Bill not found.")


def _fetch(kind: str, bill_id: int) -> dict:
    _require_kind(kind)
    row = db.get_bill(kind, bill_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Bill not found.")

    # An unpaid bill whose 15 minute quote has lapsed is re-quoted on read.
    if row["status"] == "UNPAID" and row["quote_expires_at"] <= time.time():
        rate, btc, expires = _quote(row["amount"])
        db.update_quote(bill_id, rate=rate, btc=btc, expires=expires)
        row = db.get_bill(kind, bill_id)

    return bill_to_dict(row)


def _create(kind: str, amount: float, email: str, **fields) -> dict:
    rate, btc, expires = _quote(amount)
    bill_id = db.insert_bill(
        {
            "kind": kind,
            "amount": amount,
            "email": email,
            "bitcoin_payment_address": new_bitcoin_address(),
            "bitcoin_payment_amount": btc,
            "quote_rate": rate,
            "quote_expires_at": expires,
            **fields,
        }
    )
    return _fetch(kind, bill_id)


# --------------------------------------------------------------------------- #
# bank transfers
# --------------------------------------------------------------------------- #
@router.post("/bills/bank_transfer", status_code=status.HTTP_201_CREATED)
def create_bank_transfer(payload: dict = Body(...), _: str = Depends(require_auth)) -> dict:
    errors = []

    amount, message = _validate_amount(payload.get("amount"))
    if message:
        errors.append({"field": "amount", "message": message})

    bsb_record = bsb_data.lookup(payload.get("bsb"))
    if bsb_record is None:
        errors.append({"field": "bsb", "message": "Not a valid Australian BSB."})

    account_number = _digits(payload.get("account_number"))
    if not ACCOUNT_RE.match(account_number):
        errors.append({"field": "account_number", "message": "Account number must be 5 to 10 digits."})

    description = str(payload.get("description") or "").strip()
    if len(description) > 18:
        errors.append({"field": "description", "message": "Description must be 18 characters or fewer."})

    email, message = _validate_email(payload.get("email"))
    if message:
        errors.append({"field": "email", "message": message})

    if errors:
        raise ApiValidationError(errors)

    return _create(
        "bank_transfer",
        amount=amount,
        email=email,
        bsb=bsb_record["bsb"],
        account_number=account_number,
        description=description,
    )


@router.get("/bills/bank_transfer")
def list_bank_transfers(_: str = Depends(require_auth)) -> list[dict]:
    return [bill_to_dict(row) for row in db.list_bills("bank_transfer")]


@router.get("/bills/bank_transfer/{bill_id}")
def get_bank_transfer(bill_id: int, _: str = Depends(require_auth)) -> dict:
    return _fetch("bank_transfer", bill_id)


# --------------------------------------------------------------------------- #
# BPAY bills
# --------------------------------------------------------------------------- #
@router.post("/bills/bpay", status_code=status.HTTP_201_CREATED)
def create_bpay_bill(payload: dict = Body(...), _: str = Depends(require_auth)) -> dict:
    errors = []

    amount, message = _validate_amount(payload.get("amount"))
    if message:
        errors.append({"field": "amount", "message": message})

    biller = _digits(payload.get("biller"))
    if not BILLER_RE.match(biller):
        errors.append({"field": "biller", "message": "Biller is unknown."})

    reference = _digits(payload.get("ref"))
    if not REFERENCE_RE.match(reference):
        errors.append({"field": "ref", "message": "Reference number must be 3 to 20 digits."})

    email, message = _validate_email(payload.get("email"))
    if message:
        errors.append({"field": "email", "message": message})

    if errors:
        raise ApiValidationError(errors)

    return _create("bpay", amount=amount, email=email, biller=biller, ref=reference)


@router.get("/bills/bpay")
def list_bpay_bills(_: str = Depends(require_auth)) -> list[dict]:
    return [bill_to_dict(row) for row in db.list_bills("bpay")]


@router.get("/bills/bpay/{bill_id}")
def get_bpay_bill(bill_id: int, _: str = Depends(require_auth)) -> dict:
    return _fetch("bpay", bill_id)


# --------------------------------------------------------------------------- #
# shared bill actions (not part of the blueprint: this app simulates settlement)
# --------------------------------------------------------------------------- #
@router.post("/bills/{kind}/{bill_id}/pay")
def simulate_payment(kind: str, bill_id: int, _: str = Depends(require_auth)) -> dict:
    _require_kind(kind)
    row = db.get_bill(kind, bill_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Bill not found.")
    if row["status"] != "PAID":
        db.mark_paid(bill_id)
    return _fetch(kind, bill_id)


@router.delete("/bills/{kind}/{bill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bill(kind: str, bill_id: int, _: str = Depends(require_auth)) -> None:
    _require_kind(kind)
    if not db.delete_bill(kind, bill_id):
        raise HTTPException(status_code=404, detail="Bill not found.")
