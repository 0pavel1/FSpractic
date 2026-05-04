import logging
from typing import Any

import httpx

logger = logging.getLogger("app.advice_service")


class AdviceService:
    API_URL = "https://api.adviceslip.com/advice"

    async def get_random_advice(self) -> dict[str, Any] | None:
        """
        Fetch a random piece of advice from the Advice Slip API.
        Includes error handling, timeouts, and normalization.
        """
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(self.API_URL, timeout=5.0)
                response.raise_for_status()
                data = response.json()

                # Normalization
                if "slip" in data:
                    return {
                        "id": data["slip"]["id"],
                        "text": data["slip"]["advice"],
                        "source": "Advice Slip API",
                    }
                return None

            except httpx.TimeoutException:
                logger.error("Timeout while calling Advice Slip API")
                return None
            except httpx.HTTPStatusError as e:
                logger.error(
                    f"HTTP error from Advice Slip API: {e.response.status_code}"
                )
                return None
            except Exception as e:
                logger.error(f"Unexpected error calling Advice Slip API: {str(e)}")
                return None


advice_service = AdviceService()
