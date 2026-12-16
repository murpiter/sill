from fastapi.testclient import TestClient

from sill_api.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_manifest_is_data_only():
    r = client.get("/v1/content/manifest")
    assert r.status_code == 200
    assert r.json()["version"] == 1
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["referrer-policy"] == "no-referrer"


def test_no_docs_exposed():
    assert client.get("/docs").status_code == 404


def test_write_methods_rejected():
    assert client.post("/v1/content/manifest").status_code == 405
