"""
PayGenie Backend (FastAPI)
Handles: Razorpay payments, DeepSeek AI chat, Resend email.
Auth & data CRUD live on Supabase (called directly from React frontend).
"""
from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import os
import uuid
import hmac
import hashlib
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List

import razorpay
import httpx
from fastapi import FastAPI, APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr
from supabase import create_client, Client
from emergentintegrations.llm.chat import LlmChat, UserMessage

# ── Env ─────────────────────────────────────────────────────────────
SUPABASE_URL              = os.environ["SUPABASE_URL"]
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
RAZORPAY_KEY_ID           = os.environ["RAZORPAY_KEY_ID"]
RAZORPAY_KEY_SECRET       = os.environ["RAZORPAY_KEY_SECRET"]
EMERGENT_LLM_KEY          = os.environ["EMERGENT_LLM_KEY"]
RESEND_API_KEY            = os.environ["RESEND_API_KEY"]

# ── Clients ─────────────────────────────────────────────────────────
supabase_admin: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# ── App ─────────────────────────────────────────────────────────────
app = FastAPI(title="PayGenie API")
api = APIRouter(prefix="/api")

# ── Plans ───────────────────────────────────────────────────────────
PLANS = {
    "starter":    {"amount": 0,       "label": "Starter"},
    "pro":        {"amount": 19900,   "label": "Pro"},          # ₹199 in paise
    "business":   {"amount": 59900,   "label": "Business"},     # ₹599 in paise
    "enterprise": {"amount": 99900,   "label": "Enterprise"},   # ₹999 in paise
}

# ════════════════════════════════════════════════════════════════════
#  HEALTH
# ════════════════════════════════════════════════════════════════════
@api.get("/")
async def root():
    return {"status": "ok", "service": "paygenie"}


# ════════════════════════════════════════════════════════════════════
#  RAZORPAY — CREATE ORDER
# ════════════════════════════════════════════════════════════════════
class CreateOrderReq(BaseModel):
    plan:    str
    user_id: str

@api.post("/razorpay/create-order")
async def create_order(req: CreateOrderReq):
    plan_info = PLANS.get(req.plan)
    if not plan_info or plan_info["amount"] == 0:
        raise HTTPException(400, "Invalid plan")

    receipt = f"rcpt_{req.user_id[:8]}_{int(datetime.now().timestamp())}"[:40]

    order = razorpay_client.order.create({
        "amount":   plan_info["amount"],
        "currency": "INR",
        "receipt":  receipt,
        "notes":    {"user_id": req.user_id, "plan": req.plan},
    })

    # Save pending subscription
    try:
        supabase_admin.table("subscriptions").insert({
            "org_id":            req.user_id,
            "plan":              req.plan,
            "razorpay_order_id": order["id"],
            "amount":            plan_info["amount"] / 100,
            "currency":          "INR",
            "status":            "pending",
        }).execute()
    except Exception as e:
        logging.error(f"sub insert failed: {e}")

    return {
        "order_id": order["id"],
        "amount":   plan_info["amount"],
        "currency": "INR",
        "key_id":   RAZORPAY_KEY_ID,
        "plan":     req.plan,
    }


# ════════════════════════════════════════════════════════════════════
#  RAZORPAY — VERIFY PAYMENT
# ════════════════════════════════════════════════════════════════════
class VerifyPayReq(BaseModel):
    razorpay_order_id:   str
    razorpay_payment_id: str
    razorpay_signature:  str
    user_id:             str
    plan:                str

@api.post("/razorpay/verify-payment")
async def verify_payment(req: VerifyPayReq):
    body     = f"{req.razorpay_order_id}|{req.razorpay_payment_id}".encode()
    expected = hmac.new(RAZORPAY_KEY_SECRET.encode(), body, hashlib.sha256).hexdigest()

    if not hmac.compare_digest(expected, req.razorpay_signature):
        raise HTTPException(400, "Invalid signature")

    period_start = datetime.now(timezone.utc)
    period_end   = period_start + timedelta(days=30)

    # Activate subscription
    supabase_admin.table("subscriptions").update({
        "razorpay_payment_id": req.razorpay_payment_id,
        "razorpay_signature":  req.razorpay_signature,
        "status":              "active",
        "period_start":        period_start.isoformat(),
        "period_end":          period_end.isoformat(),
    }).eq("razorpay_order_id", req.razorpay_order_id).execute()

    # Upgrade user's plan
    supabase_admin.table("profiles").update({
        "plan":         req.plan,
        "plan_expires": period_end.isoformat(),
    }).eq("id", req.user_id).execute()

    return {"success": True, "plan": req.plan, "expires": period_end.isoformat()}


# ════════════════════════════════════════════════════════════════════
#  DEEPSEEK — AI PAYROLL CHAT
# ════════════════════════════════════════════════════════════════════
class ChatMsg(BaseModel):
    role:    str   # 'user' | 'assistant'
    content: str

class ChatReq(BaseModel):
    messages: List[ChatMsg]
    context:  Optional[dict] = None    # employees, totals, plan, etc.

SYS_PROMPT = """You are PayGenie AI — a friendly Indian-payroll assistant.

You help with:
- Salary breakdowns (PF=12% gross, ESI=0.75% gross, TDS=10% (gross+bonus), PT=₹200 flat)
- Net salary calculations: net = (gross+bonus)*(daysWorked/totalDays) - PF - ESI - TDS - PT
- Salary hike analysis
- Compliance Q&A (Form 24Q, ECR, PF, ESI, TDS slabs)
- General payroll guidance

Keep replies concise (under 120 words), use ₹ for currency, and cite the formula when computing.
If user asks about their data, use the JSON context provided."""

@api.post("/ai/chat")
async def ai_chat(req: ChatReq):
    if not req.messages:
        raise HTTPException(400, "No messages provided")

    # Build a system prompt with optional user context + prior conversation
    sys = SYS_PROMPT
    if req.context:
        sys += f"\n\nUser context (JSON): {req.context}"
    prior = req.messages[:-1]
    if prior:
        history = "\n".join(f"{m.role.upper()}: {m.content}" for m in prior)
        sys += f"\n\nPrior conversation:\n{history}"

    last = req.messages[-1]
    if last.role != "user":
        raise HTTPException(400, "Last message must be from user")

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message=sys,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        reply = await chat.send_message(UserMessage(text=last.content))
        return {"reply": str(reply)}
    except Exception as e:
        logging.error(f"LLM chat error: {e}")
        raise HTTPException(500, f"AI chat failed: {str(e)}")


# ════════════════════════════════════════════════════════════════════
#  RESEND — EMAIL PAYSLIP
# ════════════════════════════════════════════════════════════════════
class EmailReq(BaseModel):
    to:      EmailStr
    subject: str
    html:    str
    from_name: Optional[str] = "PayGenie"

@api.post("/email/send")
async def send_email(req: EmailReq):
    async with httpx.AsyncClient() as cx:
        r = await cx.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {RESEND_API_KEY}",
                "Content-Type":  "application/json",
            },
            json={
                "from":    f"{req.from_name} <onboarding@resend.dev>",
                "to":      [req.to],
                "subject": req.subject,
                "html":    req.html,
            },
        )
    if r.status_code >= 400:
        raise HTTPException(r.status_code, r.text)
    return r.json()


# ════════════════════════════════════════════════════════════════════
#  ADMIN SIGNUP (bypasses email confirmation)
# ════════════════════════════════════════════════════════════════════
class SignupReq(BaseModel):
    email:    EmailStr
    password: str
    name:     str
    company:  str

@api.post("/auth/signup")
async def admin_signup(req: SignupReq):
    try:
        # 1. Create user as admin (auto-confirmed)
        res = supabase_admin.auth.admin.create_user({
            "email": req.email,
            "password": req.password,
            "email_confirm": True,
            "user_metadata": {"name": req.name, "company": req.company},
        })
        user_id = res.user.id
    except Exception as e:
        msg = str(e)
        if "already" in msg.lower() or "registered" in msg.lower() or "exists" in msg.lower():
            raise HTTPException(409, "An account with this email already exists. Please sign in.")
        raise HTTPException(400, f"Signup failed: {msg}")

    # 2. Insert profile (table must exist)
    try:
        supabase_admin.table("profiles").upsert({
            "id":      user_id,
            "name":    req.name,
            "company": req.company,
            "email":   req.email,
            "plan":    "starter",
        }, on_conflict="id").execute()
    except Exception as e:
        logging.warning(f"profile insert skipped: {e}")

    return {"success": True, "user_id": user_id}


# ════════════════════════════════════════════════════════════════════
#  SCHEMA HEALTH CHECK
# ════════════════════════════════════════════════════════════════════
@api.get("/setup/check")
async def check_setup():
    tables = ["profiles", "employees", "payslips", "leaves", "subscriptions"]
    status = {}
    for t in tables:
        try:
            supabase_admin.table(t).select("id", count="exact").limit(0).execute()
            status[t] = "ok"
        except Exception as e:
            status[t] = "missing"
    all_ok = all(v == "ok" for v in status.values())
    return {"ready": all_ok, "tables": status}


# ════════════════════════════════════════════════════════════════════
#  WIRE-UP
# ════════════════════════════════════════════════════════════════════
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
