import asyncio
import html
import logging
import os
import sqlite3
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("mtn-loans")

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

if not BOT_TOKEN or not CHAT_ID:
    raise RuntimeError("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID")

TG_API = f"https://api.telegram.org/bot{BOT_TOKEN}"

# Set USE_POLLING=true in Render env if you want polling instead of webhook.
USE_POLLING = os.getenv("USE_POLLING", "false").lower() == "true"

# Optional: if set, Telegram must send this value in X-Telegram-Bot-Api-Secret-Token
WEBHOOK_SECRET = os.getenv("TELEGRAM_WEBHOOK_SECRET")

DB_PATH = os.getenv("DB_PATH", "applications.db")

# Extra frontend origins, comma-separated, e.g. "https://myapp.com,https://www.myapp.com"
EXTRA_ORIGINS = [
    o.strip() for o in os.getenv("FRONTEND_ORIGINS", "").split(",") if o.strip()
]


# ---------------------------------------------------------------------------
# Database helpers (sync — call via asyncio.to_thread from async code)
# ---------------------------------------------------------------------------

def init_db() -> None:
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            amount INTEGER NOT NULL,
            months INTEGER NOT NULL,
            purpose TEXT NOT NULL,
            city TEXT NOT NULL,
            phone_last4 TEXT
        )
        """
    )
    conn.commit()
    conn.close()


def save_application(app_id: str, data: dict) -> None:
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


def get_application_db(app_id: str) -> dict | None:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    row = conn.execute(
        "SELECT * FROM applications WHERE id = ?", (app_id,)
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def update_status_db(app_id: str, status: str) -> None:
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        "UPDATE applications SET status = ? WHERE id = ?", (status, app_id)
    )
    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class LoanRequest(BaseModel):
    amount: int = Field(..., ge=100_000, le=10_000_000)
    months: int = Field(..., ge=1, le=24)
    purpose: str = Field(..., min_length=2, max_length=200)
    city: str = Field(..., min_length=2, max_length=100)
    phone_last4: str = Field(default="", max_length=4)

    @field_validator("purpose", "city")
    @classmethod
    def strip_text(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be blank")
        return v

    @field_validator("phone_last4")
    @classmethod
    def digits_only(cls, v: str) -> str:
        v = v.strip()
        if v and not v.isdigit():
            raise ValueError("phone_last4 must contain digits only")
        return v


# ---------------------------------------------------------------------------
# Telegram helpers
# ---------------------------------------------------------------------------

def _esc(value: object) -> str:
    """Escape text for Telegram HTML parse mode."""
    return html.escape(str(value))


async def send_telegram_approval(app_id: str, data: LoanRequest) -> None:
    text = (
        "📄 <b>New Demo Loan Application</b>\n"
        f"ID: <code>{_esc(app_id)}</code>\n"
        f"Amount: UGX {data.amount:,}\n"
        f"Months: {data.months}\n"
        f"Purpose: {_esc(data.purpose)}\n"
        f"City: {_esc(data.city)}\n"
        f"Phone last 4: {_esc(data.phone_last4 or 'N/A')}"
    )
    reply_markup = {
        "inline_keyboard": [
            [
                {"text": "✅ Accept", "callback_data": f"approve:{app_id}"},
                {"text": "❌ Deny", "callback_data": f"deny:{app_id}"},
            ]
        ]
    }
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(
            f"{TG_API}/sendMessage",
            json={
                "chat_id": CHAT_ID,
                "text": text,
                "parse_mode": "HTML",
                "reply_markup": reply_markup,
            },
        )
    if r.status_code != 200:
        logger.error("sendMessage failed: %s - %s", r.status_code, r.text)
        raise HTTPException(status_code=502, detail="Failed to notify Telegram")
    logger.info("sendMessage ok for %s", app_id)


async def answer_callback(callback_id: str, text: str) -> None:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            await client.post(
                f"{TG_API}/answerCallbackQuery",
                json={"callback_query_id": callback_id, "text": text},
            )
    except Exception:
        logger.exception("answerCallbackQuery failed")


async def edit_message_decision(
    chat_id: int, message_id: int, app_id: str, status: str
) -> None:
    item = await asyncio.to_thread(get_application_db, app_id) or {}
    icon = "✅ ACCEPTED" if status == "approved" else "❌ DENIED"
    text = (
        f"<b>{icon}</b>\n"
        f"ID: <code>{_esc(app_id)}</code>\n"
        f"Amount: UGX {int(item.get('amount', 0)):,}\n"
        f"Months: {_esc(item.get('months', ''))}\n"
        f"Purpose: {_esc(item.get('purpose', ''))}"
    )
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            f"{TG_API}/editMessageText",
            json={
                "chat_id": chat_id,
                "message_id": message_id,
                "text": text,
                "parse_mode": "HTML",
                # Empty keyboard removes the Accept/Deny buttons
                "reply_markup": {"inline_keyboard": []},
            },
        )
    if r.status_code != 200:
        logger.warning("editMessageText failed: %s - %s", r.status_code, r.text)


async def process_telegram_update(update: dict) -> dict:
    """Handle one Telegram update. Never raises — always returns ok."""
    try:
        callback = update.get("callback_query")
        if not callback:
            return {"ok": True}

        data = callback.get("data", "")
        callback_id = callback.get("id")
        msg = callback.get("message") or {}
        chat_id = (msg.get("chat") or {}).get("id")
        message_id = msg.get("message_id")

        if not callback_id or ":" not in data:
            if callback_id:
                await answer_callback(callback_id, "Invalid action")
            return {"ok": True}

        action, app_id = data.split(":", 1)
        item = await asyncio.to_thread(get_application_db, app_id)

        if not item:
            await answer_callback(callback_id, "Application not found")
            return {"ok": True}

        if item["status"] != "pending":
            await answer_callback(callback_id, f"Already {item['status']}")
            return {"ok": True}

        if action not in ("approve", "deny"):
            await answer_callback(callback_id, "Unknown action")
            return {"ok": True}

        new_status = "approved" if action == "approve" else "denied"
        await asyncio.to_thread(update_status_db, app_id, new_status)

        emoji = "✅" if new_status == "approved" else "❌"
        await answer_callback(callback_id, f"Loan {new_status} {emoji}")

        if chat_id and message_id:
            await edit_message_decision(chat_id, message_id, app_id, new_status)
    except Exception:
        logger.exception("Error processing Telegram update")
    return {"ok": True}


# ---------------------------------------------------------------------------
# Polling (used when USE_POLLING=true)
# ---------------------------------------------------------------------------

polling_task: asyncio.Task | None = None


async def poll_telegram() -> None:
    # Must delete webhook before polling, otherwise Telegram returns 409 Conflict.
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(f"{TG_API}/deleteWebhook")
            logger.info("deleteWebhook: %s - %s", r.status_code, r.text)
    except Exception:
        logger.exception("deleteWebhook failed")

    offset: int | None = None
    backoff = 1

    while True:
        try:
            params: dict = {"timeout": 25}
            if offset is not None:
                params["offset"] = offset

            async with httpx.AsyncClient(timeout=35) as client:
                r = await client.get(f"{TG_API}/getUpdates", params=params)

            if r.status_code == 200:
                backoff = 1
                for update in r.json().get("result", []):
                    offset = update["update_id"] + 1
                    await process_telegram_update(update)
            elif r.status_code == 409:
                logger.warning("getUpdates 409 conflict — deleting webhook again")
                async with httpx.AsyncClient(timeout=10) as client:
                    await client.post(f"{TG_API}/deleteWebhook")
                await asyncio.sleep(2)
            else:
                logger.error("getUpdates error: %s - %s", r.status_code, r.text)
                await asyncio.sleep(backoff)
                backoff = min(backoff * 2, 30)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Polling loop error")
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 30)


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()

    global polling_task
    if USE_POLLING:
        polling_task = asyncio.create_task(poll_telegram(), name="telegram-polling")
        logger.info("Started Telegram polling mode")
    else:
        # Webhook mode: rely on manual /telegram/setup or startup RENDER_EXTERNAL_URL
        logger.info("Running in webhook mode")
    try:
        yield
    finally:
        if polling_task:
            polling_task.cancel()
            await asyncio.gather(polling_task, return_exceptions=True)
            logger.info("Stopped Telegram polling task")


app = FastAPI(title="MTN Loans Demo Approval API", lifespan=lifespan)

# Render terminates TLS in front of the app. Trust proxy headers from any host.
app.add_middleware(ProxyHeadersMiddleware, trusted_hosts="*")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        *EXTRA_ORIGINS,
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
    await asyncio.to_thread(save_application, app_id, record)
    await send_telegram_approval(app_id, req)
    return {"id": app_id, "status": "pending"}


@app.get("/applications/{app_id}")
async def get_application(app_id: str):
    item = await asyncio.to_thread(get_application_db, app_id)
    if not item:
        raise HTTPException(status_code=404, detail="Application not found")
    return item


@app.post("/telegram/webhook")
async def telegram_webhook(
    update: dict,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
):
    if WEBHOOK_SECRET and x_telegram_bot_api_secret_token != WEBHOOK_SECRET:
        raise HTTPException(status_code=403, detail="Invalid secret token")
    return await process_telegram_update(update)


@app.get("/telegram/status")
async def telegram_status():
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            me = await client.get(f"{TG_API}/getMe")
            info = await client.get(f"{TG_API}/getWebhookInfo")
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Telegram unreachable: {e}")
    return {
        "getMe": me.json(),
        "getWebhookInfo": info.json(),
    }


@app.get("/telegram/setup")
async def telegram_setup(request: Request):
    if USE_POLLING:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                r = await client.post(f"{TG_API}/deleteWebhook")
        except httpx.HTTPError as e:
            raise HTTPException(status_code=502, detail=f"Telegram unreachable: {e}")
        return {"mode": "polling", "deleteWebhook": r.json()}

    base_url = os.getenv("RENDER_EXTERNAL_URL")
    if not base_url:
        base_url = str(request.base_url).rstrip("/")

    if base_url.startswith("http://"):
        base_url = base_url.replace("http://", "https://", 1)

    webhook_url = f"{base_url}/telegram/webhook"
    payload: dict = {"url": webhook_url, "drop_pending_updates": True}
    if WEBHOOK_SECRET:
        payload["secret_token"] = WEBHOOK_SECRET

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.post(f"{TG_API}/setWebhook", json=payload)
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Telegram unreachable: {e}")

    return {"mode": "webhook", "url": webhook_url, "response": r.json()}