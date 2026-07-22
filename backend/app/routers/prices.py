"""Oil prices router."""
from fastapi import APIRouter, Depends
from app.services.digital_twin import digital_twin
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/prices", tags=["prices"])


@router.get("/")
async def get_prices(current_user: User = Depends(get_current_user)):
    """Get latest oil prices."""
    return {"prices": digital_twin.oil_prices}


@router.get("/brent")
async def get_brent(current_user: User = Depends(get_current_user)):
    """Get latest Brent crude price."""
    return digital_twin.oil_prices.get("BRENT", {"price_usd": 82.45, "change_pct_24h": 0.0})


@router.get("/market-summary")
async def get_market_summary(current_user: User = Depends(get_current_user)):
    """Get comprehensive market summary including prices and supply chain status."""
    prices = digital_twin.oil_prices
    corridors = list(digital_twin.corridors.values())
    avg_risk = sum(c.get("risk_score", 0) for c in corridors) / len(corridors) if corridors else 0
    
    return {
        "prices": prices,
        "market_sentiment": "bearish" if avg_risk > 60 else "neutral" if avg_risk > 30 else "bullish",
        "supply_risk_index": round(avg_risk, 1),
        "high_risk_corridors": [
            c["code"] for c in corridors if c.get("risk_level") in ["high", "severe"]
        ],
        "recommendation": digital_twin.procurement_recommendation,
    }
