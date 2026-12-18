from fastapi import APIRouter, Depends, HTTPException

from .. import bsb
from ..auth import require_auth

router = APIRouter(tags=["BSB"])


@router.get("/bsb/{value}")
def get_bsb(value: str, _: str = Depends(require_auth)) -> dict:
    record = bsb.lookup(value)
    if record is None:
        raise HTTPException(status_code=404, detail="Unknown BSB.")
    return record
