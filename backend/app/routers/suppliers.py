"""Suppliers router."""
from fastapi import APIRouter, Depends
from app.services.digital_twin import digital_twin
from app.services.optimizer import SUPPLIER_PROFILES
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])


@router.get("/")
async def list_suppliers(current_user: User = Depends(get_current_user)):
    """List all supplier countries with profiles."""
    return {"suppliers": SUPPLIER_PROFILES}


@router.get("/active")
async def list_active_suppliers(current_user: User = Depends(get_current_user)):
    """List non-sanctioned active suppliers."""
    return {
        "suppliers": [
            s for s in SUPPLIER_PROFILES
            if s["india_relationship"] != "sanctioned" and s["daily_capacity_kbd"] > 0
        ]
    }
