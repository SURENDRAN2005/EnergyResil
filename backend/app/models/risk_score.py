from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from app.database import Base


class RiskScore(Base):
    __tablename__ = "risk_scores"

    id = Column(Integer, primary_key=True, index=True)
    corridor_id = Column(Integer, ForeignKey("corridors.id"), index=True)
    corridor_code = Column(String(50))
    
    # Score breakdown
    overall_score = Column(Float, default=0.0)        # 0-100
    geopolitical_score = Column(Float, default=0.0)   # 0-100
    weather_score = Column(Float, default=0.0)        # 0-100
    traffic_score = Column(Float, default=0.0)        # 0-100
    sanction_score = Column(Float, default=0.0)       # 0-100
    news_sentiment_score = Column(Float, default=0.0) # 0-100 (higher = more negative)
    
    # AI analysis
    ai_summary = Column(String(500))
    confidence = Column(Float, default=0.0)           # 0-1
    triggering_events = Column(JSON)                  # list of event strings
    
    # Prediction
    predicted_delay_hours = Column(Float, default=0.0)
    predicted_cost_increase_pct = Column(Float, default=0.0)
    
    computed_at = Column(DateTime(timezone=True), server_default=func.now())
