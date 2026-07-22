"""Dashboard router — serves the full digital twin snapshot."""
from fastapi import APIRouter, Depends
from app.services.digital_twin import digital_twin
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/snapshot")
async def get_snapshot(current_user: User = Depends(get_current_user)):
    """Returns the complete live Digital Twin snapshot."""
    return digital_twin.get_snapshot()


@router.get("/health")
async def get_health_score(current_user: User = Depends(get_current_user)):
    """Supply chain health summary."""
    snapshot = digital_twin.get_snapshot()
    corridors = snapshot["corridors"]
    
    severe = sum(1 for c in corridors if c.get("risk_level") == "severe")
    high = sum(1 for c in corridors if c.get("risk_level") == "high")
    moderate = sum(1 for c in corridors if c.get("risk_level") == "moderate")
    
    return {
        "health_score": snapshot["health_score"],
        "status": (
            "critical" if severe >= 2 else
            "high_risk" if high >= 2 or severe >= 1 else
            "moderate_risk" if moderate >= 2 else
            "stable"
        ),
        "corridor_risks": {
            "severe": severe,
            "high": high,
            "moderate": moderate,
            "low": len(corridors) - severe - high - moderate,
        },
        "active_alerts": snapshot["active_alerts"],
        "critical_alerts": snapshot["critical_alerts"],
        "spr_days_remaining": snapshot["spr"]["consumption_days"],
        "oil_prices": snapshot["oil_prices"],
        "last_updated": snapshot["last_updated"],
    }
