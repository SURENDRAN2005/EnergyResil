from sqlalchemy import Column, Integer, String, Float, DateTime, JSON, Boolean, Text
from sqlalchemy.sql import func
from app.database import Base


class Scenario(Base):
    __tablename__ = "scenarios"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    created_by = Column(String(100))
    
    # Input parameters (modifier settings)
    parameters = Column(JSON)  # {
    #   hormuz_closure_pct: 0-100,
    #   bab_el_mandeb_closure_pct: 0-100,
    #   red_sea_closure_pct: 0-100,
    #   suez_closure_pct: 0-100,
    #   cape_of_good_hope_closure_pct: 0-100,
    #   brent_price_delta_pct: -50 to +200,
    #   sanctioned_countries: [...],
    #   demand_increase_pct: -30 to +50,
    #   spr_release_kbd: 0-2000,
    # }
    
    # Computed impact results
    results = Column(JSON)  # {
    #   supply_reduction_pct: float,
    #   refinery_utilization_pct: float,
    #   spr_days_remaining: float,
    #   price_increase_pct: float,
    #   economic_impact_bn_usd: float,
    #   recommended_actions: [...],
    #   alternative_routes: [...],
    #   alternative_suppliers: [...],
    # }
    
    status = Column(String(20), default="pending")  # pending, running, completed, failed
    is_saved = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))
