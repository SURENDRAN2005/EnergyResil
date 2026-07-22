from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, JSON
from sqlalchemy.sql import func
from app.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    
    # Classification
    severity = Column(String(20), nullable=False)  # critical, high, moderate, low, info
    category = Column(String(50))   # geopolitical, weather, price, shipping, sanctions
    
    # Content
    title = Column(String(300), nullable=False)
    summary = Column(Text)
    affected_corridors = Column(JSON)   # list of corridor codes
    affected_countries = Column(JSON)   # list of country codes
    
    # Source
    source_url = Column(String(500))
    source_name = Column(String(200))
    
    # AI metadata
    ai_extracted = Column(Boolean, default=False)
    confidence = Column(Float, default=0.0)
    event_type = Column(String(100))  # war, sanction, piracy, weather_event, etc.
    
    # Status
    is_active = Column(Boolean, default=True)
    is_acknowledged = Column(Boolean, default=False)
    acknowledged_by = Column(String(100))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True))
