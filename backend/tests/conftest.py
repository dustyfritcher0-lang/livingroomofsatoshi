import os
import tempfile
from pathlib import Path

import pytest

_TMP_DIR = tempfile.mkdtemp(prefix="lros-tests-")
os.environ["DATABASE_PATH"] = str(Path(_TMP_DIR) / "test.db")
os.environ["LIVE_RATES"] = "0"
os.environ["SEED_DEMO"] = "0"
os.environ["API_USERNAME"] = "demo"
os.environ["API_PASSWORD"] = "satoshi"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def auth():
    return ("demo", "satoshi")
