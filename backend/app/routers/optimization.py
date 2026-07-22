"""Procurement optimization router."""
from fastapi import APIRouter, Depends, Query
from app.services.optimizer import optimize_procurement
from app.services.digital_twin import digital_twin
from app.services.ai_engine import generate_procurement_recommendation
from app.services.optimizer import SUPPLIER_PROFILES
from app.routers.auth import get_current_user
from app.models.user import User
from typing import Optional

router = APIRouter(prefix="/api/optimization", tags=["optimization"])


@router.get("/recommend")
async def get_procurement_recommendation(
    demand_kbd: float = Query(4500, description="India's daily crude demand in kbd"),
    refinery: str = Query("Jamnagar (Reliance)", description="Target refinery"),
    current_user: User = Depends(get_current_user),
):
    """Run procurement optimization for current risk conditions."""
    corridor_risks = {
        code: {"overall_score": data.get("risk_score", 0)}
        for code, data in digital_twin.corridors.items()
    }
    
    result = optimize_procurement(
        corridor_risks=corridor_risks,
        current_demand_kbd=demand_kbd,
        target_refinery=refinery,
    )
    
    # Augment with AI recommendation
    ai_rec = await generate_procurement_recommendation(
        corridor_risks=corridor_risks,
        suppliers=SUPPLIER_PROFILES,
    )
    
    return {
        "optimization": result,
        "ai_recommendation": ai_rec,
        "conditions": {
            "total_demand_kbd": demand_kbd,
            "target_refinery": refinery,
            "high_risk_corridors": [
                c for c, d in corridor_risks.items() if d["overall_score"] > 50
            ],
        },
    }


@router.get("/suppliers/rank")
async def rank_suppliers(
    refinery: str = Query("Jamnagar (Reliance)"),
    current_user: User = Depends(get_current_user),
):
    """Rank all suppliers by multi-criteria score for current conditions."""
    corridor_risks = {
        code: {"overall_score": data.get("risk_score", 0)}
        for code, data in digital_twin.corridors.items()
    }
    result = optimize_procurement(
        corridor_risks=corridor_risks,
        target_refinery=refinery,
    )
    return {
        "ranked_suppliers": result.get("optimized_suppliers", []),
        "notes": result.get("notes", []),
    }
