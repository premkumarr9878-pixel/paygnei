"""PayGenie Backend API Tests"""
import os
import time
import pytest
import requests
from pathlib import Path
from dotenv import load_dotenv

# Load frontend .env to get backend URL
load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
TS = int(time.time())
TEST_EMAIL = f"pgtest_{TS}@paygenie.app"
TEST_PASSWORD = "Test1234!"

# Shared state across tests
state = {"user_id": None, "email": TEST_EMAIL}


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ── HEALTH ──────────────────────────────────────────────────────────
def test_health(session):
    r = session.get(f"{BASE_URL}/api/", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"


def test_setup_check(session):
    r = session.get(f"{BASE_URL}/api/setup/check", timeout=20)
    assert r.status_code == 200
    data = r.json()
    assert data.get("ready") is True, f"Setup not ready: {data}"
    for t in ["profiles", "employees", "payslips", "leaves", "subscriptions"]:
        assert data["tables"].get(t) == "ok", f"table {t} not ok: {data}"


# ── AUTH SIGNUP ─────────────────────────────────────────────────────
def test_signup_success(session):
    r = session.post(f"{BASE_URL}/api/auth/signup", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD,
        "name": "PG Test",
        "company": "Test Co",
    }, timeout=30)
    assert r.status_code == 200, f"signup failed: {r.status_code} {r.text}"
    data = r.json()
    assert data.get("success") is True
    assert "user_id" in data
    # rough UUID check
    assert len(data["user_id"]) >= 32
    state["user_id"] = data["user_id"]


def test_signup_duplicate(session):
    r = session.post(f"{BASE_URL}/api/auth/signup", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD,
        "name": "PG Test",
        "company": "Test Co",
    }, timeout=30)
    assert r.status_code == 409, f"expected 409 got {r.status_code}: {r.text}"


# ── RAZORPAY ────────────────────────────────────────────────────────
def test_create_order_pro(session):
    if not state["user_id"]:
        pytest.skip("no user_id from signup")
    r = session.post(f"{BASE_URL}/api/razorpay/create-order", json={
        "plan": "pro",
        "user_id": state["user_id"],
    }, timeout=30)
    assert r.status_code == 200, f"{r.status_code}: {r.text}"
    data = r.json()
    assert data["amount"] == 299900
    assert data["currency"] == "INR"
    assert data["key_id"].startswith("rzp_test_")
    assert "order_id" in data


def test_create_order_starter_rejected(session):
    uid = state["user_id"] or "00000000-0000-0000-0000-000000000000"
    r = session.post(f"{BASE_URL}/api/razorpay/create-order", json={
        "plan": "starter",
        "user_id": uid,
    }, timeout=20)
    assert r.status_code == 400


def test_verify_payment_bogus_signature(session):
    uid = state["user_id"] or "00000000-0000-0000-0000-000000000000"
    r = session.post(f"{BASE_URL}/api/razorpay/verify-payment", json={
        "razorpay_order_id":   "order_x",
        "razorpay_payment_id": "pay_x",
        "razorpay_signature":  "bogus",
        "user_id":             uid,
        "plan":                "pro",
    }, timeout=20)
    assert r.status_code == 400
    assert "signature" in r.text.lower() or "invalid" in r.text.lower()


# ── DEEPSEEK AI CHAT ────────────────────────────────────────────────
def test_ai_chat(session):
    r = session.post(f"{BASE_URL}/api/ai/chat", json={
        "messages": [
            {"role": "user", "content": "Calculate net salary if gross is 60000 bonus 5000 daysWorked 31 totalDays 31"}
        ]
    }, timeout=60)
    assert r.status_code == 200, f"{r.status_code}: {r.text}"
    data = r.json()
    reply = data.get("reply", "").lower()
    assert any(k in reply for k in ["pf", "net", "salary"]), f"unexpected reply: {reply}"
