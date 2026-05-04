import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_get_advice(client: AsyncClient):
    response = await client.get("/api/v1/external/advice")
    assert response.status_code == 200
    data = response.json()
    assert "text" in data
    assert "source" in data
    assert data["source"] in ["Advice Slip API", "Local Fallback"]
