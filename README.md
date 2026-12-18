livingroomofsatoshi
===================

Pay any Australian bill or bank account with bitcoin. The API contract this app
implements lives in [`apiary.apib`](./apiary.apib).

What's here
-----------

| Path | What it is |
| --- | --- |
| `backend/` | FastAPI service implementing the blueprint: HTTP Basic auth, AUD/BTC rate, BSB lookup, bank transfers, BPAY bills |
| `frontend/` | Vite + React dashboard for creating, quoting and settling bills |
| `apiary.apib` | The original API Blueprint |

Running it
----------

Development mode, with reload on both sides:

```bash
# API on :8000
cd backend
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# Web on :5173 (proxies /api to :8000)
cd frontend
npm install
npm run dev
```

Development API credentials are `demo` / `satoshi`; set `API_USERNAME` and
`API_PASSWORD` to change them. The database is SQLite, created on first start at
`DATABASE_PATH` (default `backend/data/app.db`), and seeded with a few example
bills unless `SEED_DEMO=0`.

The web app keeps the API credentials in `sessionStorage` and sends them as a
Basic auth header, so every request hits the same authenticated API the
blueprint documents.

API
---

All endpoints live under `/api/v1` and require HTTP Basic auth.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/current_rate` | AUD/BTC rate, cached 30 seconds |
| POST | `/bills/bank_transfer` | Create a bank transfer bill |
| GET | `/bills/bank_transfer` | List bank transfer bills |
| GET | `/bills/bank_transfer/{id}` | Fetch one (re-quotes an expired 15 minute quote) |
| POST | `/bills/bpay` | Create a BPAY bill |
| GET | `/bills/bpay` | List BPAY bills |
| GET | `/bills/bpay/{id}` | Fetch one (re-quotes an expired 15 minute quote) |
| GET | `/bsb/{bsb}` | BSB data, 404 when the BSB is not issued |
| POST | `/bills/{kind}/{id}/pay` | Mark a bill paid (app extension) |
| DELETE | `/bills/{kind}/{id}` | Delete a bill (app extension) |

Interactive docs: `/docs` on the API.

Note on the bitcoin leg
-----------------------

This is a working implementation of the blueprint's contract, not a money
transmitter. Bills are quoted a freshly generated, well formed bitcoin address,
the exchange rate comes from Coinbase (falling back to a simulated rate when it
is unreachable), and settlement is simulated through `/pay` rather than watched
on chain. No real funds move.

Tests
-----

```bash
cd backend && python -m pytest
```
