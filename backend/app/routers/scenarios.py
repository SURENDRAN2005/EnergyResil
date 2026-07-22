"""Scenario Builder router — persists all runs to SQLite."""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.database import get_db
from app.models.scenario import Scenario
from app.services.digital_twin import digital_twin
from app.services.optimizer import optimize_procurement
from app.services.ai_engine import generate_procurement_recommendation
from app.services.optimizer import SUPPLIER_PROFILES
from app.schemas.schemas import ScenarioCreate, ScenarioOut
from app.routers.auth import get_current_user, require_analyst_or_admin
from app.models.user import User

router = APIRouter(prefix="/api/scenarios", tags=["scenarios"])


def _scenario_to_dict(s: Scenario) -> dict:
    """Serialize a Scenario ORM row to a plain dict for the API response."""
    results = s.results or {}
    return {
        "id": s.id,
        "name": s.name,
        "description": s.description,
        "parameters": s.parameters,
        "impact": results.get("impact"),
        "procurement": results.get("procurement"),
        "ai_recommendation": results.get("ai_recommendation"),
        "created_by": s.created_by,
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "status": s.status,
    }


@router.post("/simulate")
async def simulate_scenario(
    scenario_in: ScenarioCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_analyst_or_admin),
):
    """Run a scenario simulation and persist the result to SQLite."""
    params = scenario_in.parameters.model_dump()

    # ── 1. Run the digital-twin simulation ──────────────────────────────────
    impact = digital_twin.apply_scenario(params)

    # ── 2. Procurement optimisation ─────────────────────────────────────────
    procurement = optimize_procurement(
        corridor_risks={c["code"]: c for c in impact.get("scenario_corridors", {}).values()},
        scenario_params=params,
    )

    # ── 3. AI recommendation ─────────────────────────────────────────────────
    ai_rec = await generate_procurement_recommendation(
        corridor_risks={
            c["code"]: {"overall_score": c.get("risk_score", 0)}
            for c in impact.get("scenario_corridors", {}).values()
        },
        suppliers=SUPPLIER_PROFILES,
        scenario_params=params,
    )

    # ── 4. Persist to SQLite ─────────────────────────────────────────────────
    db_scenario = Scenario(
        name=scenario_in.name,
        description=scenario_in.description
            or f"Scenario simulated on {datetime.now().strftime('%d/%m/%Y, %H:%M:%S')}",
        created_by=current_user.username,
        parameters=params,
        results={
            "impact": impact,
            "procurement": procurement,
            "ai_recommendation": ai_rec,
        },
        status="completed",
        is_saved=True,
        completed_at=datetime.now(timezone.utc),
    )
    db.add(db_scenario)
    await db.commit()
    await db.refresh(db_scenario)

    return _scenario_to_dict(db_scenario)


@router.get("/")
async def list_scenarios(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all saved scenarios (newest first)."""
    result = await db.execute(
        select(Scenario).order_by(Scenario.created_at.desc())
    )
    scenarios = result.scalars().all()
    return {"scenarios": [_scenario_to_dict(s) for s in scenarios]}


@router.get("/{scenario_id}")
async def get_scenario(
    scenario_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific scenario result."""
    result = await db.execute(select(Scenario).where(Scenario.id == scenario_id))
    scenario = result.scalar_one_or_none()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return _scenario_to_dict(scenario)


@router.delete("/{scenario_id}")
async def delete_scenario(
    scenario_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_analyst_or_admin),
):
    """Delete a scenario from the database."""
    result = await db.execute(select(Scenario).where(Scenario.id == scenario_id))
    scenario = result.scalar_one_or_none()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    await db.delete(scenario)
    await db.commit()
    return {"message": "Scenario deleted", "success": True}
