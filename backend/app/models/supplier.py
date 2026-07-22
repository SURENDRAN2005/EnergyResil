from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text
from sqlalchemy.sql import func
from app.database import Base


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    country = Column(String(100), nullable=False)
    country_code = Column(String(5), nullable=False)  # ISO 3166-1 alpha-2
    region = Column(String(100))
    latitude = Column(Float)
    longitude = Column(Float)
    
    # Supply info
    crude_grade = Column(String(200))  # e.g., "Arab Light, Arab Heavy"
    daily_export_kbd = Column(Float)   # thousands of barrels per day
    india_import_pct = Column(Float)   # % of India's total imports
    india_import_kbd = Column(Float)   # kbd to India
    
    # Risk metrics
    geopolitical_stability = Column(Float, default=50.0)  # 0-100, higher = more stable
    sanction_risk = Column(Float, default=0.0)            # 0-100
    is_sanctioned = Column(Boolean, default=False)
    
    # Relationship
    primary_corridor = Column(String(100))  # main shipping corridor used
    port_of_origin = Column(String(200))
    
    # Metadata
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
