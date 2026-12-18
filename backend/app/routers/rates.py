from fastapi import APIRouter, Depends

from .. import rates
from ..auth import require_auth

router = APIRouter(tags=["Rates"])


@router.get("/current_rate")
def current_rate(_: str = Depends(require_auth)) -> dict:
    rate = rates.current_rate()
    return {
        "amount": rate["amount"],
        "currency": "AUD",
        "source": rate["source"],
        "updated_at": rate["updated_at"],
    }
