"""AUD/BTC exchange rate, cached for 30 seconds as the blueprint describes.

A live rate is fetched from Coinbase when LIVE_RATES=1 (the default). If the
request fails — offline sandbox, rate limit — the app falls back to a simulated
random walk around SIMULATED_BTC_AUD so quotes always resolve.
"""

import os
import random
import time
from datetime import datetime, timezone

import httpx

TTL_SECONDS = 30
LIVE_URL = "https://api.coinbase.com/v2/prices/BTC-AUD/spot"

_cache: dict = {"amount": None, "source": None, "updated_at": None, "fetched_at": 0.0}


def _simulated_amount() -> float:
    base = float(os.getenv("SIMULATED_BTC_AUD", "148500"))
    return round(base * (1 + random.uniform(-0.015, 0.015)), 2)


def _live_amount() -> float | None:
    try:
        response = httpx.get(LIVE_URL, timeout=2.5)
        response.raise_for_status()
        return round(float(response.json()["data"]["amount"]), 2)
    except Exception:
        return None


def current_rate() -> dict:
    now = time.time()
    if _cache["amount"] is not None and now - _cache["fetched_at"] < TTL_SECONDS:
        return {"amount": _cache["amount"], "source": _cache["source"], "updated_at": _cache["updated_at"]}

    amount, source = None, "simulated"
    if os.getenv("LIVE_RATES", "1") == "1":
        amount = _live_amount()
        if amount is not None:
            source = "coinbase"
    if amount is None:
        amount = _simulated_amount()

    _cache.update(
        amount=amount,
        source=source,
        fetched_at=now,
        updated_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
    )
    return {"amount": _cache["amount"], "source": _cache["source"], "updated_at": _cache["updated_at"]}


def reset_cache() -> None:
    _cache.update(amount=None, source=None, updated_at=None, fetched_at=0.0)
