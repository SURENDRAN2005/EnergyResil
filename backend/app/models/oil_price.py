from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.sql import func
from app.database import Base


class OilPrice(Base):
    __tablename__ = "oil_prices"

    id = Column(Integer, primary_key=True, index=True)
    
    commodity = Column(String(50), nullable=False)  # BRENT, WTI, OPEC_BASKET, DUBAI
    price_usd = Column(Float, nullable=False)
    change_24h = Column(Float, default=0.0)          # absolute change in USD
    change_pct_24h = Column(Float, default=0.0)      # percentage change
    
    high_24h = Column(Float)
    low_24h = Column(Float)
    volume = Column(Float)
    
    source = Column(String(100))   # EIA, Alpha Vantage, simulated
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
