"""Alerts router."""
from fastapi import APIRouter, Depends, Query
from app.services.digital_twin import digital_twin
from app.routers.auth import get_current_user
from app.models.user import User
from typing import Optional

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("/")
async def list_alerts(
    severity: Optional[str] = Query(None, description="Filter by: critical, high, moderate, low"),
    limit: int = Query(50, le=200),
    current_user: User = Depends(get_current_user),
):
    """List alerts, optionally filtered by severity."""
    alerts = digital_twin.alerts
    if severity:
        alerts = [a for a in alerts if a.get("severity") == severity]
    return {
        "alerts": alerts[:limit],
        "total": len(alerts),
        "summary": {
            "critical": sum(1 for a in digital_twin.alerts if a.get("severity") == "critical"),
            "high": sum(1 for a in digital_twin.alerts if a.get("severity") == "high"),
            "moderate": sum(1 for a in digital_twin.alerts if a.get("severity") == "moderate"),
        }
    }


@router.post("/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
):
    """Mark an alert as acknowledged."""
    for alert in digital_twin.alerts:
        if alert.get("id") == alert_id:
            alert["is_acknowledged"] = True
            alert["acknowledged_by"] = current_user.username
            return {"message": "Alert acknowledged", "success": True}
    return {"message": "Alert not found", "success": False}
