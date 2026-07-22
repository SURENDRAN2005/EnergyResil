"""Corridors router."""
from fastapi import APIRouter, Depends
from app.services.digital_twin import digital_twin
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/corridors", tags=["corridors"])


@router.get("/")
async def list_corridors(current_user: User = Depends(get_current_user)):
    """List all shipping corridors with current risk scores."""
    return {"corridors": list(digital_twin.corridors.values())}


@router.get("/{code}")
async def get_corridor(code: str, current_user: User = Depends(get_current_user)):
    """Get detailed info for a specific corridor."""
    corridor = digital_twin.corridors.get(code.upper())
    if not corridor:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"Corridor {code} not found")
    return corridor
