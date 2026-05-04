import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

@pytest.mark.asyncio
async def test_robots_txt(client: AsyncClient):
    response = await client.get("/robots.txt")
    assert response.status_code == 200
    assert "User-agent" in response.text

@pytest.mark.asyncio
async def test_sitemap_xml(client: AsyncClient):
    response = await client.get("/sitemap.xml")
    assert response.status_code == 200
    assert "xml" in response.headers["content-type"]
