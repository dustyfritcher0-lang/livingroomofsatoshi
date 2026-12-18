from datetime import datetime, timedelta, timezone

from app import db


def _create_bpay(client, auth, **overrides):
    payload = {"amount": 123.45, "biller": "23796", "ref": "1000023451"}
    payload.update(overrides)
    return client.post("/api/v1/bills/bpay", auth=auth, json=payload)


def test_every_endpoint_requires_basic_auth(client):
    assert client.get("/api/v1/current_rate").status_code == 401
    assert client.get("/api/v1/bills/bpay").status_code == 401
    assert client.post("/api/v1/bills/bpay", json={}).status_code == 401
    assert client.get("/api/v1/bsb/638001").status_code == 401
    assert client.get("/api/v1/current_rate", auth=("demo", "wrong")).status_code == 401


def test_current_rate(client, auth):
    response = client.get("/api/v1/current_rate", auth=auth)
    assert response.status_code == 200
    body = response.json()
    assert body["currency"] == "AUD"
    assert body["amount"] > 0


def test_bsb_lookup_accepts_documented_formats(client, auth):
    for value in ("638001", "638-001", "638 001"):
        response = client.get(f"/api/v1/bsb/{value}", auth=auth)
        assert response.status_code == 200
        assert response.json() == {
            "bsb": "638001",
            "mnemonic": "HBS",
            "bank_name": "Heritage Bank Limited",
        }


def test_unknown_bsb_returns_404(client, auth):
    assert client.get("/api/v1/bsb/000000", auth=auth).status_code == 404


def test_create_bank_transfer(client, auth):
    response = client.post(
        "/api/v1/bills/bank_transfer",
        auth=auth,
        json={
            "amount": 246.40,
            "bsb": "306-460",
            "account_number": 460808934,
            "description": "For Invoice 12345",
        },
    )
    assert response.status_code == 201
    bill = response.json()
    assert bill["status"] == "UNPAID"
    assert bill["bsb"] == "306460"
    assert bill["account_number"] == "460808934"
    assert bill["description"] == "For Invoice 12345"
    assert bill["bitcoin_payment_address"].startswith("1")
    assert bill["bitcoin_payment_amount"] > 0

    rate = client.get("/api/v1/current_rate", auth=auth).json()["amount"]
    assert abs(bill["bitcoin_payment_amount"] - round(246.40 / rate, 8)) < 1e-6


def test_bank_transfer_validation_returns_documented_error_shape(client, auth):
    response = client.post(
        "/api/v1/bills/bank_transfer",
        auth=auth,
        json={
            "amount": -5,
            "bsb": "000000",
            "account_number": "12",
            "description": "x" * 19,
            "email": "not-an-email",
        },
    )
    assert response.status_code == 400
    body = response.json()
    assert isinstance(body, list)
    assert {error["field"] for error in body} == {
        "amount",
        "bsb",
        "account_number",
        "description",
        "email",
    }


def test_create_and_fetch_bpay_bill(client, auth):
    created = _create_bpay(client, auth)
    assert created.status_code == 201
    bill = created.json()
    assert bill["status"] == "UNPAID"
    assert bill["biller"] == "23796"
    assert bill["ref"] == "1000023451"

    fetched = client.get(f"/api/v1/bills/bpay/{bill['id']}", auth=auth)
    assert fetched.status_code == 200
    assert fetched.json()["id"] == bill["id"]

    listed = client.get("/api/v1/bills/bpay", auth=auth)
    assert listed.status_code == 200
    assert any(item["id"] == bill["id"] for item in listed.json())

    # a BPAY bill is not reachable through the bank transfer endpoint
    assert client.get(f"/api/v1/bills/bank_transfer/{bill['id']}", auth=auth).status_code == 404


def test_bpay_validation_errors(client, auth):
    response = client.post(
        "/api/v1/bills/bpay",
        auth=auth,
        json={"amount": "not money", "biller": "abc", "ref": "1"},
    )
    assert response.status_code == 400
    assert {error["field"] for error in response.json()} == {"amount", "biller", "ref"}


def test_email_list_is_normalised(client, auth):
    response = _create_bpay(client, auth, email="one@example.com, two@example.com")
    assert response.status_code == 201
    assert response.json()["email"] == "one@example.com,two@example.com"


def test_expired_quote_is_refreshed_on_read(client, auth):
    bill = _create_bpay(client, auth).json()
    with db.get_conn() as connection:
        connection.execute(
            "UPDATE bills SET quote_expires_at = ? WHERE id = ?", (0, bill["id"])
        )

    refreshed = client.get(f"/api/v1/bills/bpay/{bill['id']}", auth=auth).json()
    expires = datetime.fromisoformat(refreshed["quote_expires_at"])
    assert expires > datetime.now(timezone.utc) + timedelta(minutes=5)
    assert refreshed["bitcoin_payment_amount"] > 0


def test_simulated_payment_marks_bill_paid(client, auth):
    bill = _create_bpay(client, auth, amount=10, biller="1818", ref="123456").json()
    paid = client.post(f"/api/v1/bills/bpay/{bill['id']}/pay", auth=auth)
    assert paid.status_code == 200
    assert paid.json()["status"] == "PAID"
    assert paid.json()["paid_at"] is not None


def test_delete_bill(client, auth):
    bill = _create_bpay(client, auth).json()
    assert client.delete(f"/api/v1/bills/bpay/{bill['id']}", auth=auth).status_code == 204
    assert client.get(f"/api/v1/bills/bpay/{bill['id']}", auth=auth).status_code == 404
    assert client.delete(f"/api/v1/bills/bpay/{bill['id']}", auth=auth).status_code == 404
