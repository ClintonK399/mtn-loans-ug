import os
import uuid
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

if not BOT_TOKEN or not CHAT_ID:
    raise RuntimeError("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID")

TG_API = f"https://api.telegram.org/bot{BOT_TOKEN}"

app = FastAPI(title="MTN Loans Demo Approval API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for demo. Use a database in production.
applications: dict[str, dict] = {}


class LoanRequest(BaseModel):
    amount: int = Field(..., ge=100000, le=10000000)
    months: int = Field(..., ge=1, le=24)
    purpose: str
    city: str
    phone_last4: str = Field(default="", max_length=4)


async def send_telegram_approval(app_id: str, data: LoanRequest):
    text = (
        "📄 *New Demo Loan Application*\n"
        f"ID: `{app_id}`\n"
        f"Amount: UGX {data.amount:,}\n"
        f"Months: {data.months}\n"
        f"Purpose: {data.purpose}\n"
        f"City: {data.city}\n"
        f"Phone last 4: {data.phone_last4 or 'N/A'}"
    )
    reply_markup = {
        "inline_keyboard": [[
            {"text": "✅ Accept", "callback_data": f"approve:{app_id}"},
            {"text": "❌ Deny", "callback_data": f"deny:{app_id}"},
        ]]
    }

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{TG_API}/sendMessage",
            json={
                "chat_id": CHAT_ID,
                "text": text,
                "parse_mode": "Markdown",
                "reply_markup": reply_markup,
            },
        )
        if r.status_code != 200:
            raise HTTPException(status_code=500, detail=f"Telegram error: {r.text}")


async def answer_callback(callback_id: str, text: str):
    async with httpx.AsyncClient(timeout=10) as client:
        await client.post(
            f"{TG_API}/answerCallbackQuery",
            json={"callback_query_id": callback_id, "text": text},
        )


async def edit_message_decision(chat_id: int, message_id: int, app_id: str, status: str):
    item = applications.get(app_id, {})
    icon = "✅ ACCEPTED" if status == "approved" else "❌ DENIED"
    text = (
        f"{icon}\n"
        f"ID: `{app_id}`\n"
        f"Amount: UGX {item.get('amount', 0):,}\n"
        f"Months: {item.get('months', '')}\n"
        f"Purpose: {item.get('purpose', '')}"
    )
    async with httpx.AsyncClient(timeout=10) as client:
        await client.post(
            f"{TG_API}/editMessageText",
            json={
                "chat_id": chat_id,
                "message_id": message_id,
                "text": text,
                "parse_mode": "Markdown",
            },
        )


@app.on_event("startup")
async def set_webhook():
    external_url = os.getenv("RENDER_EXTERNAL_URL")
    if external_url:
        # Force HTTPS as Telegram requires it
        if external_url.startswith("http://"):
            external_url = external_url.replace("http://", "https://", 1)

        webhook_url = f"{external_url}/telegram/webhook"
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                r = await client.post(
                    f"{TG_API}/setWebhook",
                    json={"url": webhook_url},
                )
                # Log the response to confirm success
                print(f"Webhook setup response: {r.status_code} - {r.text}")
        except Exception as e:
            print(f"Failed to set webhook: {e}")


@app.get("/")
def health():
    return {"status": "ok", "service": "mtn-loans-demo-backend"}


@app.post("/applications")
async def create_application(req: LoanRequest):
    app_id = uuid.uuid4().hex[:8]
    applications[app_id] = {
        "id": app_id,
        "status": "pending",
        "amount": req.amount,
        "months": req.months,
        "purpose": req.purpose,
        "city": req.city,
        "phone_last4": req.phone_last4,
    }
    await send_telegram_approval(app_id, req)
    return {"id": app_id, "status": "pending"}


@app.get("/applications/{app_id}")
async def get_application(app_id: str):
    item = applications.get(app_id)
    if not item:
        raise HTTPException(status_code=404, detail="Application not found")
    return item


@app.post("/telegram/webhook")
async def telegram_webhook(update: dict):
    callback = update.get("callback_query")
    if not callback:
        return {"ok": True}

    data = callback.get("data", "")
    callback_id = callback["id"]
    msg = callback.get("message", {})
    chat_id = msg.get("chat", {}).get("id")
    message_id = msg.get("message_id")

    if ":" not in data:
        await answer_callback(callback_id, "Invalid action")
        return {"ok": True}

    action, app_id = data.split(":", 1)
    item = applications.get(app_id)

    if not item:
        await answer_callback(callback_id, "Application not found")
        return {"ok": True}

    if item["status"] != "pending":
        await answer_callback(callback_id, f"Already {item['status']}")
        return {"ok": True}

    if action == "approve":
        item["status"] = "approved"
        await answer_callback(callback_id, "Loan approved ✅")
        if chat_id and message_id:
            await edit_message_decision(chat_id, message_id, app_id, "approved")
    elif action == "deny":
        item["status"] = "denied"
        await answer_callback(callback_id, "Loan denied ❌")
        if chat_id and message_id:
            await edit_message_decision(chat_id, message_id, app_id, "denied")
    else:
        await answer_callback(callback_id, "Unknown action")

    return {"ok": True}