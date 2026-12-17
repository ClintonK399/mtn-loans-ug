import os
import uuid
import sqlite3
import asyncio
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.proxy_headers import ProxyHeadersMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

if not BOT_TOKEN or not CHAT_ID:
    raise RuntimeError("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID")

TG_API = f"https://api.telegram.org/bot{BOT_TOKEN}"

# Set USE_POLLING=true in Render env if you want polling instead of webhook.
USE_POLLING = os.getenv("USE_POLLING", "false").lower() == "true"

DB_PATH = os.getenv("DB_PATH", "applications.db")


def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            amount INTEGER NOT NULL,
            months INTEGER NOT NULL,
            purpose TEXT NOT NULL,
            city TEXT NOT NULL,
            phone_last4 TEXT
        )
    """)
    conn.commit()
    conn.close()


def save_application(app_id: str, data: dict):
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        INSERT OR REPLACE INTO applications
        (id, status, amount, months, purpose, city, phone_last4)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            app_id,
            data.get("status", "pending"),
            data["amount"],
            data["months"],
            data["purpose"],
            data["city"],
            data.get("phone_last4", ""),
        ),
    )
    conn.commit()
    conn.close()


def get_application_db(app_id: str):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    row = conn.execute(
        "SELECT * FROM applications WHERE id = ?", (app_id,)
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def update_status_db(app_id: str, status: str):
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        "UPDATE applications SET status = ? WHERE id = ?", (status, app_id)
    )
    conn.commit()
    conn.close()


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
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(
            f"{TG_API}/sendMessage",
            json={
                "chat_id": CHAT_ID,
                "text": text,
                "parse_mode": "Markdown",
                "reply_markup": reply_markup,
            },
        )
        print(f"sendMessage response: {r.status_code} - {r.text}")
        if r.status_code != 200:
            raise HTTPException(status_code=500, detail=f"Telegram error: {r.text}")


async def answer_callback(callback_id: str, text: str):
    async with httpx.AsyncClient(timeout=10) as client:
        await client.post(
            f"{TG_API}/answerCallbackQuery",
            json={"callback_query_id": callback_id, "text": text},
        )


async def edit_message_decision(chat_id: int, message_id: int, app_id: str, status: str):
    item = get_application_db(app_id) or {}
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


async def process_telegram_update(update: dict):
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
    item = get_application_db(app_id)

    if not item:
        await answer_callback(callback_id, "Application not found")
        return {"ok": True}

    if item["status"] != "pending":
        await answer_callback(callback_id, f"Already {item['status']}")
        return {"ok": True}

    if action == "approve":
        update_status_db(app_id, "approved")
        await answer_callback(callback_id, "Loan approved ✅")
        if chat_id and message_id:
            await edit_message_decision(chat_id, message_id, app_id, "approved")
    elif action == "deny":
        update_status_db(app_id, "denied")
        await answer_callback(callback_id, "Loan denied ❌")
        if chat_id and message_id:
            await edit_message_decision(chat_id, message_id, app_id, "denied")
    else:
        await answer_callback(callback_id, "Unknown action")

    return {"ok": True}


polling_task = None


async def poll_telegram():
    # Must delete webhook before polling, otherwise Telegram returns 409 Conflict.
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(f"{TG_API}/deleteWebhook")
        print(f"deleteWebhook response: {r.status_code} - {r.text}")

    offset = None
    while True:
        try:
            params = {"timeout": 25}
            if offset is not None:
                params["offset"] = offset

            async with httpx.AsyncClient(timeout=35) as client:
                r = await client.get(f"{TG_API}/getUpdates", params=params)
                if r.status_code == 200:
                    payload = r.json()
                    for update in payload.get("result", []):
                        offset = update["update_id"] + 1
                        await process_telegram_update(update)
                else:
                    print(f"getUpdates error: {r.status_code} - {r.text}")
        except Exception as e:
            print(f"Polling loop error: {e}")
        await asyncio.sleep(1)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()

    global polling_task
    if USE_POLLING:
        polling_task = asyncio.create_task(poll_telegram())
        print("Started Telegram polling mode")
    else:
        # Webhook mode: rely on manual /telegram/setup or startup RENDER_EXTERNAL_URL
        print("Running in webhook mode")
    yield
    if polling_task:
        polling_task.cancel()


app = FastAPI(title="MTN Loans Demo Approval API", lifespan=lifespan)

app.add_middleware(ProxyHeadersMiddleware, trusted_hosts="*")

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


@app.get("/")
def health():
    return {
        "status": "ok",
        "service": "mtn-loans-demo-backend",
        "mode": "polling" if USE_POLLING else "webhook",
    }


@app.post("/applications")
async def create_application(req: LoanRequest):
    app_id = uuid.uuid4().hex[:8]
    record = {
        "id": app_id,
        "status": "pending",
        "amount": req.amount,
        "months": req.months,
        "purpose": req.purpose,
        "city": req.city,
        "phone_last4": req.phone_last4,
    }
    save_application(app_id, record)
    await send_telegram_approval(app_id, req)
    return {"id": app_id, "status": "pending"}


@app.get("/applications/{app_id}")
async def get_application(app_id: str):
    item = get_application_db(app_id)
    if not item:
        raise HTTPException(status_code=404, detail="Application not found")
    return item


@app.post("/telegram/webhook")
async def telegram_webhook(update: dict):
    return await process_telegram_update(update)


@app.get("/telegram/status")
async def telegram_status():
    async with httpx.AsyncClient(timeout=10) as client:
        me = await client.get(f"{TG_API}/getMe")
        info = await client.get(f"{TG_API}/getWebhookInfo")
    return {
        "getMe": me.json(),
        "getWebhookInfo": info.json(),
    }


@app.get("/telegram/setup")
async def telegram_setup(request: Request):
    if USE_POLLING:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.post(f"{TG_API}/deleteWebhook")
        return {"mode": "polling", "deleteWebhook": r.json()}

    base_url = os.getenv("RENDER_EXTERNAL_URL")
    if not base_url:
        base_url = str(request.base_url).rstrip("/")

    if base_url.startswith("http://"):
        base_url = base_url.replace("http://", "https://", 1)

    webhook_url = f"{base_url}/telegram/webhook"
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            f"{TG_API}/setWebhook",
            json={"url": webhook_url, "drop_pending_updates": True},
        )
    return {"mode": "webhook", "url": webhook_url, "response": r.json()}