"""HTTP Basic authentication for the API.

The API blueprint requires HTTP Basic Auth on every endpoint. Credentials come
from the API_USERNAME / API_PASSWORD environment variables; the defaults are
development credentials documented in AGENTS.md.
"""

import os
import secrets

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials

security = HTTPBasic(auto_error=False)

REALM = "Living Room of Satoshi"


def require_auth(credentials: HTTPBasicCredentials | None = Depends(security)) -> str:
    username = os.getenv("API_USERNAME", "demo")
    password = os.getenv("API_PASSWORD", "satoshi")

    authorised = credentials is not None and secrets.compare_digest(
        credentials.username.encode(), username.encode()
    ) and secrets.compare_digest(credentials.password.encode(), password.encode())

    if not authorised:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API credentials.",
            headers={"WWW-Authenticate": f'Basic realm="{REALM}"'},
        )

    return credentials.username
