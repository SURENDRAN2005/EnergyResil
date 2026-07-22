from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, JSON
from sqlalchemy.sql import func
from app.database import Base


class Corridor(Base):
    __tablename__ = "corridors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, unique=True)  # e.g., "Strait of Hormuz"
    code = Column(String(50), nullable=False, unique=True)   # e.g., "SH"
    
    # Geography
    region = Column(String(100))
    waypoints = Column(JSON)  # list of {lat, lng} for rendering the route
    chokepoint_lat = Column(Float)
    chokepoint_lng = Column(Float)
    
    # Traffic
    daily_tankers = Column(Integer, default=0)   # tankers per day
    annual_mbd = Column(Float, default=0.0)       # million barrels/day throughput
    india_dependency_pct = Column(Float, default=0.0)  # % of India's oil using this corridor
    
    # Risk (live, updated by AI engine)
    risk_score = Column(Float, default=0.0)       # 0-100
    risk_level = Column(String(20), default="low") # low, moderate, high, severe
    risk_factors = Column(JSON)                   # list of risk factor strings
    
    # Status flags
    is_partially_closed = Column(Boolean, default=False)
    closure_pct = Column(Float, default=0.0)      # 0-100% closure scenario
    
    # Metadata
    description = Column(Text)
    alternative_routes = Column(JSON)  # list of corridor codes
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
