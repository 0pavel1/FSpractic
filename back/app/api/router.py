from fastapi import APIRouter

from app.api.v1.endpoints import admin, auth, external, meetings

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(meetings.router, prefix="/meetings", tags=["meetings"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(external.router, prefix="/external", tags=["external"])
