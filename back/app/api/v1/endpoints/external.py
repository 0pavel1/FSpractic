from fastapi import APIRouter

from app.services.advice_service import advice_service

router = APIRouter()


@router.get("/advice")
async def get_advice():
    advice = await advice_service.get_random_advice()
    if not advice:
        # Graceful degradation: return a default advice instead of 500
        return {
            "id": 0,
            "text": "Keep calm and keep meetings productive.",
            "source": "Local Fallback",
        }
    return advice
