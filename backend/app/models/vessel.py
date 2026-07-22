from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean
from sqlalchemy.sql import func
from app.database import Base


class Vessel(Base):
    __tablename__ = "vessels"

    id = Column(Integer, primary_key=True, index=True)
    
    # Identification
    mmsi = Column(String(20), unique=True)
    name = Column(String(200))
    vessel_type = Column(String(50), default="VLCC")  # VLCC, Suezmax, Aframax
    flag = Column(String(5))    # country code
    
    # Position (AIS data)
    latitude = Column(Float)
    longitude = Column(Float)
    heading = Column(Float)      # degrees 0-360
    speed_knots = Column(Float)
    
    # Voyage
    departure_port = Column(String(200))
    destination_port = Column(String(200))
    departure_country = Column(String(100))
    cargo_type = Column(String(50), default="Crude Oil")
    cargo_kbd = Column(Float)    # thousands of barrels
    
    # Status
    status = Column(String(50), default="underway")  # underway, anchored, at_port, delayed
    corridor = Column(String(50))    # current corridor code
    eta = Column(DateTime(timezone=True))
    
    is_india_bound = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    
    last_updated = Column(DateTime(timezone=True), server_default=func.now())
