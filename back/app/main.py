import logging
from contextlib import asynccontextmanager

import requests
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from sqlalchemy import select

from app.api.router import api_router
from app.core.config import settings
from app.core.logging import setup_logging
from app.db.session import AsyncSessionLocal, engine
from app.models.meeting import Meeting


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    logger = logging.getLogger("app")
    logger.info("🚀 Starting application...")
    logger.info(f"🔧 Log level: {settings.LOG_LEVEL}")

    try:
        # Проверяем IP, который видит интернет изнутри контейнера
        response = requests.get("https://ifconfig.me", timeout=10)
        print(f"DEBUG: Current Container IP: {response.text}")
    except Exception as e:
        print(f"DEBUG: Proxy Error: {e}")
    yield

    logger.info("⛔ Application shutdown")

    await engine.dispose()


app = FastAPI(title=settings.PROJECT_NAME, version="1.0.0", lifespan=lifespan)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger = logging.getLogger("app.global_error")
    logger.error(f"Global error occurred: {exc}", exc_info=True)

    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal Server Error",
            "message": "Something went wrong on our side. Please try again later.",
        },
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Error-Code"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots_txt():
    content = """User-agent: *
Allow: /
Allow: /share/
Disallow: /admin/
Disallow: /settings/
Disallow: /meetings/

Sitemap: https://ai-meeting-assistant.com/sitemap.xml
"""
    return content


@app.get("/sitemap.xml")
async def sitemap_xml():
    # In a real app, you'd get the actual domain from config
    base_url = "https://ai-meeting-assistant.com"

    static_pages = ["", "/login", "/signup"]

    async with AsyncSessionLocal() as session:
        # Only include public meetings in sitemap
        result = await session.execute(select(Meeting.id).where(Meeting.is_public))
        public_meeting_ids = result.scalars().all()

    xml_content = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml_content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

    for page in static_pages:
        xml_content += f"  <url>\n    <loc>{base_url}{page}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n"

    for m_id in public_meeting_ids:
        xml_content += f"  <url>\n    <loc>{base_url}/share/{m_id}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n"

    xml_content += "</urlset>"

    return Response(content=xml_content, media_type="application/xml")


@app.get("/health")
async def health_check():
    return {"status": "ok", "app": settings.PROJECT_NAME, "mode": "dev"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
