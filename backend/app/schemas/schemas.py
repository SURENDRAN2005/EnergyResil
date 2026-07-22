"""Pydantic schemas for request/response validation."""
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime


# ─── Auth ────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: Optional[str] = None
    role: str = "viewer"
    department: Optional[str] = None

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str]
    role: str
    department: Optional[str]
    is_active: bool
    class Config:
        from_attributes = True


# ─── Scenario ─────────────────────────────────────────────────────────────────

class ScenarioParams(BaseModel):
    hormuz_closure_pct: float = 0.0       # 0-100
    bab_el_mandeb_closure_pct: float = 0.0
    red_sea_closure_pct: float = 0.0
    suez_closure_pct: float = 0.0
    cape_closure_pct: float = 0.0
    brent_price_delta_pct: float = 0.0    # -50 to +200
    demand_increase_pct: float = 0.0
    spr_release_kbd: float = 0.0
    sanctioned_countries: List[str] = ["Iran"]

class ScenarioCreate(BaseModel):
    name: str
    description: Optional[str] = None
    parameters: ScenarioParams

class ScenarioOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    parameters: Optional[Dict]
    results: Optional[Dict]
    status: str
    created_at: datetime
    class Config:
        from_attributes = True


# ─── Alert ───────────────────────────────────────────────────────────────────

class AlertOut(BaseModel):
    id: int
    severity: str
    category: Optional[str]
    title: str
    summary: Optional[str]
    affected_corridors: Optional[List[str]]
    event_type: Optional[str]
    confidence: Optional[float]
    source_url: Optional[str]
    source_name: Optional[str]
    created_at: datetime
    is_active: bool
    class Config:
        from_attributes = True


# ─── General ─────────────────────────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str
    success: bool = True
