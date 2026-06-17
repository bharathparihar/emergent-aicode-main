import os
import json
import uuid
import base64
import logging
import asyncio
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Optional, List

# pyrefly: ignore [missing-import]
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie, Depends
# pyrefly: ignore [missing-import]
from fastapi.staticfiles import StaticFiles
# pyrefly: ignore [missing-import]
from starlette.middleware.cors import CORSMiddleware
# pyrefly: ignore [missing-import]
from pydantic import BaseModel
# pyrefly: ignore [missing-import]
from dotenv import load_dotenv
# pyrefly: ignore [missing-import]
import httpx
# pyrefly: ignore [missing-import]
from psycopg_pool import AsyncConnectionPool
# pyrefly: ignore [missing-import]
from psycopg.rows import dict_row

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

IMAGES_DIR = ROOT_DIR / "generated_images"
IMAGES_DIR.mkdir(exist_ok=True)

EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
DATABASE_URL = os.environ["DATABASE_URL"]

db_pool = AsyncConnectionPool(conninfo=DATABASE_URL, open=False)

app = FastAPI(title="AI SEO Content Generator")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"


class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: str = ""


async def get_current_user(
    request: Request,
    session_token: Optional[str] = Cookie(None),
) -> User:
    token = session_token
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    async with db_pool.connection() as conn:
        async with conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                "SELECT user_id, expires_at FROM user_sessions WHERE session_token = %s",
                (token,)
            )
            session_doc = await cur.fetchone()

    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")

    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")

    async with db_pool.connection() as conn:
        async with conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                "SELECT user_id, email, name, picture FROM users WHERE user_id = %s",
                (session_doc["user_id"],)
            )
            user_doc = await cur.fetchone()

    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user_doc)


@api_router.post("/auth/session")
async def process_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")

    async with httpx.AsyncClient(timeout=15) as hc:
        r = await hc.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": session_id})
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        data = r.json()

    email = data["email"]
    async with db_pool.connection() as conn:
        async with conn.cursor(row_factory=dict_row) as cur:
            await cur.execute("SELECT user_id FROM users WHERE email = %s", (email,))
            existing = await cur.fetchone()
            
            if existing:
                user_id = existing["user_id"]
                await cur.execute(
                    "UPDATE users SET name = %s, picture = %s WHERE user_id = %s",
                    (data["name"], data.get("picture", ""), user_id)
                )
            else:
                user_id = f"user_{uuid.uuid4().hex[:12]}"
                await cur.execute(
                    "INSERT INTO users (user_id, email, name, picture) VALUES (%s, %s, %s, %s)",
                    (user_id, email, data["name"], data.get("picture", ""))
                )
            
            session_token = data["session_token"]
            expires_at = datetime.now(timezone.utc) + timedelta(days=7)
            
            await cur.execute(
                "INSERT INTO user_sessions (session_token, user_id, expires_at) VALUES (%s, %s, %s)",
                (session_token, user_id, expires_at)
            )
            await conn.commit()

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )
    return {"user_id": user_id, "email": email, "name": data["name"], "picture": data.get("picture", "")}


@api_router.get("/auth/me", response_model=User)
async def auth_me(user: User = Depends(get_current_user)):
    return user


@api_router.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    if session_token:
        async with db_pool.connection() as conn:
            async with conn.cursor() as cur:
                await cur.execute(
                    "DELETE FROM user_sessions WHERE session_token = %s",
                    (session_token,)
                )
                await conn.commit()
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


class GenerateRequest(BaseModel):
    keyword: str
    language: str = "english"
    god_mode: bool = False
    deity: Optional[str] = None


def _build_text_system_prompt(req: GenerateRequest) -> str:
    lang = "Hindi (Devanagari script)" if req.language == "hindi" else "English"
    if req.god_mode and req.deity:
        god_part = (
            f"\nGOD/SPIRITUAL MODE is ON. The deity is '{req.deity}'. "
            "Make ALL content devotional, respectful, culturally accurate. "
            "Quotes and shayari should be devotional. Article must reference scriptures, blessings, and devotional themes."
        )
    elif req.god_mode:
        god_part = "\nGOD/SPIRITUAL MODE is ON. Make all content devotional and spiritual."
    else:
        god_part = "\nGOD/SPIRITUAL MODE is OFF. Do NOT add any religious or devotional references."

    return f"""You are an elite SEO content strategist and bilingual copywriter.
Generate content in {lang}.{god_part}

You MUST respond with a single valid JSON object (no markdown, no code fences) matching this schema exactly:
{{
  "primary_keyword": str,
  "trending_keywords": [str] (8 items),
  "long_tail_keywords": [str] (8 items),
  "related_keywords": [str] (8 items),
  "future_topics": [str] (6 items),
  "seo_title": str (max 60 chars, includes primary keyword),
  "meta_description": str (max 155 chars, compelling, includes primary keyword),
  "h1": str,
  "introduction": str (a strong 120-180 word intro paragraph),
  "article_sections": [
    {{"heading": str, "level": "h2"|"h3", "content": str (200-300 words)}}
  ] (6-8 sections mixing h2 and h3),
  "quotes": [str] (10 unique, social-media-friendly, max 180 chars each),
  "shayari": [str] (10 unique emotional shayari, 2-4 lines each, use \\n for line breaks),
  "image_prompts": [
    {{"headline": str (short impactful text overlay, 2-6 words),
      "scene": str (detailed visual scene description for an AI image generator: setting, lighting, colors, mood, style)}}
  ] (10 items, each with DIFFERENT headline & scene)
}}

Critical rules:
- Article total length should be 1000-1500 words across sections.
- Quotes and shayari MUST be ORIGINAL, human-like, not generic.
- Each image_prompts.headline MUST be different and contextually meaningful (not just the keyword).
- Image scene descriptions MUST be visually rich and varied.
- Content must be AdSense-friendly, EEAT-optimized, no spam, no keyword stuffing.
- Output ONLY the JSON object. No prose. No code fences."""


async def generate_text_content(req: GenerateRequest) -> dict:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"seo-{uuid.uuid4().hex[:8]}",
        system_message=_build_text_system_prompt(req),
    ).with_model("openai", "gpt-5.2")

    user_prompt = f'Primary keyword: "{req.keyword}". Generate the complete JSON now.'
    response = await chat.send_message(UserMessage(text=user_prompt))

    text = response.strip() if isinstance(response, str) else str(response).strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
    start = text.find("{")
    end = text.rfind("}")
    if start >= 0 and end >= 0:
        text = text[start:end + 1]
    try:
        data = json.loads(text)
    except Exception as e:
        logger.error(f"JSON parse failed: {e}; raw start: {text[:200]}")
        raise HTTPException(status_code=502, detail="AI returned invalid JSON. Please retry.")
    return data


async def generate_one_image(prompt_obj: dict, req: GenerateRequest) -> Optional[dict]:
    headline = prompt_obj.get("headline", "")
    scene = prompt_obj.get("scene", "")
    lang_text = "Hindi (Devanagari script)" if req.language == "hindi" else "English"
    style_hint = "modern elegant typography" if not req.god_mode else "ornate spiritual typography with subtle decorative motifs"

    prompt = (
        f"Create a beautiful, high-quality social-media-ready image for the keyword '{req.keyword}'.\n"
        f"Scene: {scene}\n"
        f"Aspect ratio: 4:5 portrait. HD, vibrant, professional photography or digital art style.\n"
        f"OVERLAY TEXT: render the text \"{headline}\" prominently and elegantly on the image, "
        f"in {lang_text}, using {style_hint}. The text must be crisp, perfectly spelled, easy to read.\n"
        f"Do not include any watermarks, signatures, or logos."
    )

    try:
        img_chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"img-{uuid.uuid4().hex[:8]}",
            system_message="You are an elite visual designer creating stunning, on-brand social images.",
        ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])

        _, images = await img_chat.send_message_multimodal_response(UserMessage(text=prompt))
        if not images:
            return None
        img_bytes = base64.b64decode(images[0]["data"])
    except Exception as e:
        logger.error(f"Image generation failed for '{headline}': {e}")
        return None

    slug_base = "".join(c if c.isalnum() or c == "-" else "-" for c in req.keyword.lower().replace(" ", "-"))[:40]
    headline_slug = "".join(c if c.isalnum() else "-" for c in headline.lower())[:40].strip("-") or "image"
    filename = f"{slug_base}-{headline_slug}-{uuid.uuid4().hex[:6]}.png"
    img_path = IMAGES_DIR / filename
    img_path.write_bytes(img_bytes)

    return {
        "id": uuid.uuid4().hex,
        "url": f"/api/images/{filename}",
        "filename": filename,
        "headline": headline,
        "alt": f"{req.keyword} - {headline}",
        "caption": f"Beautiful {req.keyword} image: {headline}",
        "title": f"{req.keyword} | {headline}",
    }


def build_html_export(data: dict, images: List[dict], req: GenerateRequest) -> str:
    sections_html = ""
    images_iter = iter(images)

    def next_img_html():
        try:
            img = next(images_iter)
            return f'<figure><img src="{img["url"]}" alt="{img["alt"]}" loading="lazy" /><figcaption>{img["caption"]}</figcaption></figure>'
        except StopIteration:
            return ""

    intro_html = f"<p>{data.get('introduction', '')}</p>{next_img_html()}"
    for i, sec in enumerate(data.get("article_sections", [])):
        tag = sec.get("level", "h2")
        sections_html += f"<{tag}>{sec.get('heading', '')}</{tag}><p>{sec.get('content', '')}</p>"
        if i % 2 == 0:
            sections_html += next_img_html()

    quotes_html = "<h2>Quotes</h2><ul>" + "".join(f"<li>{q}</li>" for q in data.get("quotes", [])) + "</ul>"
    shayari_html = "<h2>Shayari</h2><ul>" + "".join(
        f"<li>{s.replace(chr(10), '<br/>')}</li>" for s in data.get("shayari", [])
    ) + "</ul>"

    return f"""<!DOCTYPE html>
<html lang="{'hi' if req.language == 'hindi' else 'en'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{data.get('seo_title', '')}</title>
<meta name="description" content="{data.get('meta_description', '')}" />
</head>
<body>
<article>
<h1>{data.get('h1', '')}</h1>
{intro_html}
{sections_html}
{quotes_html}
{shayari_html}
</article>
</body>
</html>"""


@api_router.post("/generate")
async def generate_content(req: GenerateRequest, user: User = Depends(get_current_user)):
    if not req.keyword.strip():
        raise HTTPException(status_code=400, detail="keyword required")

    text_data = await generate_text_content(req)

    image_prompts = text_data.get("image_prompts", [])[:10]
    image_tasks = [generate_one_image(p, req) for p in image_prompts]
    image_results = await asyncio.gather(*image_tasks, return_exceptions=True)
    images: List[dict] = [r for r in image_results if isinstance(r, dict)]

    html_export = build_html_export(text_data, images, req)

    record_id = f"gen_{uuid.uuid4().hex[:12]}"
    
    async with db_pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                INSERT INTO generations (id, user_id, keyword, language, god_mode, deity, text, images, html_export)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    record_id,
                    user.user_id,
                    req.keyword,
                    req.language,
                    req.god_mode,
                    req.deity,
                    json.dumps(text_data),
                    json.dumps(images),
                    html_export
                )
            )
            await conn.commit()

    return {
        "id": record_id,
        "user_id": user.user_id,
        "keyword": req.keyword,
        "language": req.language,
        "god_mode": req.god_mode,
        "deity": req.deity,
        "text": text_data,
        "images": images,
        "html_export": html_export,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


@api_router.get("/history")
async def list_history(user: User = Depends(get_current_user)):
    async with db_pool.connection() as conn:
        async with conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                """
                SELECT id, keyword, language, god_mode, deity, created_at, images
                FROM generations
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT 50
                """,
                (user.user_id,)
            )
            items = await cur.fetchall()
            
    lean = []
    for it in items:
        images = it["images"]
        if isinstance(images, str):
            images = json.loads(images)
        lean.append({
            "id": it["id"],
            "keyword": it["keyword"],
            "language": it["language"],
            "god_mode": it.get("god_mode", False),
            "deity": it.get("deity"),
            "created_at": it["created_at"].isoformat() if isinstance(it["created_at"], datetime) else str(it["created_at"]),
            "thumb": (images or [{}])[0].get("url") if images else None,
            "image_count": len(images or []),
        })
    return lean


@api_router.get("/history/{record_id}")
async def get_record(record_id: str, user: User = Depends(get_current_user)):
    async with db_pool.connection() as conn:
        async with conn.cursor(row_factory=dict_row) as cur:
            await cur.execute(
                """
                SELECT id, user_id, keyword, language, god_mode, deity, text, images, html_export, created_at
                FROM generations
                WHERE id = %s AND user_id = %s
                """,
                (record_id, user.user_id)
            )
            rec = await cur.fetchone()
            
    if not rec:
        raise HTTPException(status_code=404, detail="Not found")
        
    if isinstance(rec["text"], str):
        rec["text"] = json.loads(rec["text"])
    if isinstance(rec["images"], str):
        rec["images"] = json.loads(rec["images"])
        
    rec["created_at"] = rec["created_at"].isoformat() if isinstance(rec["created_at"], datetime) else str(rec["created_at"])
    return rec


@api_router.delete("/history/{record_id}")
async def delete_record(record_id: str, user: User = Depends(get_current_user)):
    async with db_pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                "DELETE FROM generations WHERE id = %s AND user_id = %s",
                (record_id, user.user_id)
            )
            deleted_count = cur.rowcount
            await conn.commit()
            
    if deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@api_router.get("/")
async def root():
    return {"status": "ok", "service": "ai-seo-content-generator"}


app.include_router(api_router)

# Serve generated images via /api/images/<filename>
app.mount("/api/images", StaticFiles(directory=str(IMAGES_DIR)), name="images")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_db_client():
    await db_pool.open()
    async with db_pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id VARCHAR(50) PRIMARY KEY,
                    email VARCHAR(255) UNIQUE NOT NULL,
                    name VARCHAR(255),
                    picture TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                );
            """)
            await cur.execute("""
                CREATE TABLE IF NOT EXISTS user_sessions (
                    session_token VARCHAR(255) PRIMARY KEY,
                    user_id VARCHAR(50) REFERENCES users(user_id) ON DELETE CASCADE,
                    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                );
            """)
            await cur.execute("""
                CREATE TABLE IF NOT EXISTS generations (
                    id VARCHAR(50) PRIMARY KEY,
                    user_id VARCHAR(50) REFERENCES users(user_id) ON DELETE CASCADE,
                    keyword VARCHAR(255) NOT NULL,
                    language VARCHAR(50) NOT NULL,
                    god_mode BOOLEAN DEFAULT FALSE,
                    deity VARCHAR(100),
                    text JSONB NOT NULL,
                    images JSONB NOT NULL,
                    html_export TEXT NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                );
            """)
            await conn.commit()


@app.on_event("shutdown")
async def shutdown_db_client():
    await db_pool.close()
