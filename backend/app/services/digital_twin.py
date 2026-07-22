"""
Digital Twin state manager.
Maintains the live state of India's crude oil supply chain.
"""
import asyncio
import logging
import random
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

logger = logging.getLogger(__name__)

# ─── Base Corridor Configuration ─────────────────────────────────────────────

CORRIDORS_CONFIG = [
    {
        "code": "SH", "name": "Strait of Hormuz",
        "region": "Middle East / Persian Gulf",
        "chokepoint_lat": 26.57, "chokepoint_lng": 56.26,
        "daily_tankers": 21, "annual_mbd": 21.0,
        "india_dependency_pct": 57.0,
        "description": "World's most critical oil chokepoint. ~20% of global oil trade transits here.",
        "alternative_routes": ["CGH"],
        "waypoints": [
            [26.57, 56.26], [24.5, 58.5], [22.0, 60.0],
            [18.0, 63.0], [14.0, 65.5], [11.0, 68.0]
        ],
    },
    {
        "code": "BAB", "name": "Bab-el-Mandeb",
        "region": "Red Sea / Gulf of Aden",
        "chokepoint_lat": 12.58, "chokepoint_lng": 43.47,
        "daily_tankers": 6, "annual_mbd": 8.8,
        "india_dependency_pct": 15.0,
        "description": "Critical passage between Red Sea and Gulf of Aden. Significant Houthi threat.",
        "alternative_routes": ["CGH"],
        "waypoints": [
            [29.5, 32.5], [26.0, 34.5], [22.0, 37.5],
            [16.0, 41.0], [12.58, 43.47]
        ],
    },
    {
        "code": "RS", "name": "Red Sea",
        "region": "Northeast Africa",
        "chokepoint_lat": 20.0, "chokepoint_lng": 38.5,
        "daily_tankers": 5, "annual_mbd": 7.5,
        "india_dependency_pct": 14.0,
        "description": "Key transit route from Suez Canal to Bab-el-Mandeb. Targeted by Houthi attacks.",
        "alternative_routes": ["CGH"],
        "waypoints": [
            [30.0, 32.5], [27.0, 34.0], [23.0, 37.5],
            [20.0, 38.5], [16.0, 41.0], [12.58, 43.47]
        ],
    },
    {
        "code": "SC", "name": "Suez Canal",
        "region": "Egypt / Mediterranean",
        "chokepoint_lat": 30.13, "chokepoint_lng": 32.58,
        "daily_tankers": 50, "annual_mbd": 9.5,
        "india_dependency_pct": 8.0,
        "description": "Vital shortcut connecting Mediterranean and Red Sea. 12% of world trade.",
        "alternative_routes": ["CGH"],
        "waypoints": [
            [31.5, 32.0], [30.13, 32.58], [29.0, 32.7],
            [27.0, 33.5], [24.0, 37.0]
        ],
    },
    {
        "code": "CGH", "name": "Cape of Good Hope",
        "region": "South Africa",
        "chokepoint_lat": -34.36, "chokepoint_lng": 18.47,
        "daily_tankers": 8, "annual_mbd": 5.8,
        "india_dependency_pct": 6.0,
        "description": "Alternative route bypassing Red Sea and Suez. Adds 14-21 days to journey.",
        "alternative_routes": ["SC"],
        "waypoints": [
            [14.0, 0.0], [4.0, 6.0], [-5.0, 10.0],
            [-15.0, 15.0], [-28.0, 18.0], [-34.36, 18.47],
            [-34.0, 25.0], [-28.0, 32.0], [-20.0, 36.0]
        ],
    },
    {
        "code": "MED", "name": "Mediterranean Sea",
        "region": "North Africa / Southern Europe",
        "chokepoint_lat": 35.0, "chokepoint_lng": 18.0,
        "daily_tankers": 10, "annual_mbd": 3.5,
        "india_dependency_pct": 4.0,
        "description": "Carries North African and Caspian crude to European markets and beyond.",
        "alternative_routes": ["CGH"],
        "waypoints": [
            [37.0, -5.5], [36.5, 5.0], [35.0, 12.0],
            [33.0, 18.0], [31.5, 32.0]
        ],
    },
    {
        "code": "WAFR", "name": "West Africa Route",
        "region": "West Africa / Atlantic",
        "chokepoint_lat": 0.0, "chokepoint_lng": 4.0,
        "daily_tankers": 4, "annual_mbd": 2.5,
        "india_dependency_pct": 5.0,
        "description": "Connects West African producers (Nigeria, Angola) to Indian refineries.",
        "alternative_routes": ["ATL"],
        "waypoints": [
            [4.0, 6.0], [-1.0, 9.5], [-8.0, 12.5],
            [-15.0, 15.0], [-20.0, 25.0], [-25.0, 38.0],
            [-15.0, 45.0], [-5.0, 55.0], [8.0, 68.0]
        ],
    },
    {
        "code": "AMR", "name": "Americas (Atlantic)",
        "region": "Americas",
        "chokepoint_lat": 15.0, "chokepoint_lng": -60.0,
        "daily_tankers": 3, "annual_mbd": 2.0,
        "india_dependency_pct": 10.0,
        "description": "Long-haul route from US Gulf Coast, Brazil, and Venezuela to India.",
        "alternative_routes": ["WAFR"],
        "waypoints": [
            [25.0, -90.0], [15.0, -60.0], [0.0, -30.0],
            [-20.0, 0.0], [-35.0, 20.0], [-20.0, 50.0]
        ],
    },
    {
        "code": "BRS", "name": "Black Sea / Bosphorus",
        "region": "Eastern Europe / Turkey",
        "chokepoint_lat": 41.0, "chokepoint_lng": 29.0,
        "daily_tankers": 8, "annual_mbd": 3.0,
        "india_dependency_pct": 6.0,
        "description": "Key route for Russian and Caspian crude through Turkey's Bosphorus strait.",
        "alternative_routes": ["MED"],
        "waypoints": [
            [43.0, 30.5], [41.0, 29.0], [38.0, 26.0],
            [36.0, 25.0], [34.0, 25.0]
        ],
    },
]

# ─── Refinery Configuration ───────────────────────────────────────────────────

REFINERIES_CONFIG = [
    {
        "name": "Jamnagar (Reliance)", "city": "Jamnagar", "state": "Gujarat",
        "lat": 22.47, "lng": 70.05,
        "capacity_kbd": 1240, "utilization_pct": 92, "operator": "Reliance Industries",
        "crude_grades": ["Arab Light", "Arab Heavy", "Basra Light"],
        "spr_connected": True,
    },
    {
        "name": "Paradip (IOCL)", "city": "Paradip", "state": "Odisha",
        "lat": 20.31, "lng": 86.61,
        "capacity_kbd": 300, "utilization_pct": 88, "operator": "Indian Oil Corporation",
        "crude_grades": ["Arab Light", "Basra Light", "Bonny Light"],
        "spr_connected": False,
    },
    {
        "name": "Mangalore (MRPL)", "city": "Mangalore", "state": "Karnataka",
        "lat": 12.91, "lng": 74.86,
        "capacity_kbd": 330, "utilization_pct": 85, "operator": "Mangalore Refinery",
        "crude_grades": ["Arab Light", "Arab Medium", "Arab Heavy"],
        "spr_connected": True,
    },
    {
        "name": "Kochi (BPCL)", "city": "Kochi", "state": "Kerala",
        "lat": 9.94, "lng": 76.27,
        "capacity_kbd": 310, "utilization_pct": 90, "operator": "BPCL",
        "crude_grades": ["Arab Light", "Arab Heavy", "Murban"],
        "spr_connected": False,
    },
    {
        "name": "Numaligarh (NRL)", "city": "Numaligarh", "state": "Assam",
        "lat": 26.67, "lng": 93.62,
        "capacity_kbd": 60, "utilization_pct": 78, "operator": "NRL",
        "crude_grades": ["Murban", "Bonny Light", "WTI"],
        "spr_connected": False,
    },
    {
        "name": "Haldia (IOCL)", "city": "Haldia", "state": "West Bengal",
        "lat": 22.03, "lng": 88.07,
        "capacity_kbd": 150, "utilization_pct": 83, "operator": "Indian Oil Corporation",
        "crude_grades": ["Arab Light", "Arab Medium", "Basra Light"],
        "spr_connected": False,
    },
]

# ─── SPR Configuration ────────────────────────────────────────────────────────

SPR_CONFIG = {
    "total_capacity_mmb": 39.1,  # million barrels
    "current_fill_pct": 65.0,    # % of capacity
    "locations": [
        {"name": "Visakhapatnam", "state": "AP", "lat": 17.68, "lng": 83.22, "capacity_mmb": 13.3, "fill_pct": 70},
        {"name": "Mangalore", "state": "KA", "lat": 12.91, "lng": 74.86, "capacity_mmb": 11.33, "fill_pct": 62},
        {"name": "Padur", "state": "KA", "lat": 13.07, "lng": 74.75, "capacity_mmb": 14.47, "fill_pct": 64},
    ],
    "consumption_days": 9.5,  # days of total India consumption covered
    "daily_release_capacity_kbd": 500,
}


class DigitalTwin:
    """
    Manages the live state of India's crude oil supply chain.
    Updated by the scheduler, consumed by WebSocket and REST endpoints.
    """

    def __init__(self):
        self.corridors = {c["code"]: dict(c, risk_score=0, risk_level="low", risk_factors=[]) 
                         for c in CORRIDORS_CONFIG}
        self.refineries = list(REFINERIES_CONFIG)
        self.spr = dict(SPR_CONFIG)
        self.vessels: List[Dict] = []
        self.alerts: List[Dict] = []
        self.oil_prices: Dict[str, Any] = {}
        self.weather: Dict[str, Any] = {}
        self.analyzed_events: List[Dict] = []
        self.procurement_recommendation: Dict = {}
        self.last_updated = datetime.now(timezone.utc)
        self.mode = "live"  # live or scenario
        self.active_scenario: Optional[Dict] = None

    def update_corridor_risks(self, risk_scores: Dict[str, Dict]):
        for code, scores in risk_scores.items():
            if code in self.corridors:
                self.corridors[code].update({
                    "risk_score": scores.get("overall_score", 0),
                    "risk_level": scores.get("risk_level", "low"),
                    "risk_factors": scores.get("triggering_events", []),
                    "geopolitical_score": scores.get("geopolitical_score", 0),
                    "weather_score": scores.get("weather_score", 0),
                    "news_sentiment_score": scores.get("news_sentiment_score", 0),
                    "predicted_delay_hours": scores.get("predicted_delay_hours", 0),
                    "predicted_cost_increase_pct": scores.get("predicted_cost_increase_pct", 0),
                    "confidence": scores.get("confidence", 0.8),
                })

    def update_vessels(self, vessels: List[Dict]):
        self.vessels = vessels

    def update_prices(self, prices: List[Dict]):
        self.oil_prices = {p["commodity"]: p for p in prices}

    def update_weather(self, weather: Dict):
        self.weather = weather

    def add_alerts(self, events: List[Dict]):
        """Convert analyzed news events to alerts."""
        new_alerts = []
        for event in events:
            sev = event.get("severity", "info")
            if sev in ["critical", "high", "moderate"]:
                article = event.get("article", {})
                new_alerts.append({
                    "id": len(self.alerts) + len(new_alerts) + 1,
                    "severity": sev,
                    "category": "geopolitical",
                    "title": (article.get("title") or "Geopolitical Event Detected")[:200],
                    "summary": (event.get("summary") or "")[:300],
                    "affected_corridors": event.get("affected_corridors") or [],
                    "affected_countries": event.get("affected_countries") or [],
                    "event_type": event.get("event_type") or "unknown",
                    "confidence": event.get("confidence") or 0.7,
                    "source_url": article.get("url") or "",
                    "source_name": article.get("source") or "",
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "is_active": True,
                })
        # Keep only latest 50 alerts
        self.alerts = (new_alerts + self.alerts)[:50]

    def apply_scenario(self, params: Dict) -> Dict:
        """
        Apply scenario parameters and compute impact.
        Returns impact analysis dict.
        """
        import copy
        scenario_corridors = copy.deepcopy(self.corridors)
        
        # Apply closures
        closure_map = {
            "SH": params.get("hormuz_closure_pct", 0),
            "BAB": params.get("bab_el_mandeb_closure_pct", 0),
            "RS": params.get("red_sea_closure_pct", 0),
            "SC": params.get("suez_closure_pct", 0),
            "CGH": params.get("cape_closure_pct", 0),
        }
        
        total_supply_impact_pct = 0
        for code, closure_pct in closure_map.items():
            if closure_pct > 0 and code in scenario_corridors:
                corridor = scenario_corridors[code]
                india_dep = corridor.get("india_dependency_pct", 0)
                supply_loss = (india_dep * closure_pct / 100)
                total_supply_impact_pct += supply_loss
                
                # Increase risk score
                new_risk = min(100, corridor.get("risk_score", 50) + closure_pct * 0.5)
                scenario_corridors[code]["risk_score"] = new_risk
                scenario_corridors[code]["risk_level"] = (
                    "severe" if new_risk >= 75 else
                    "high" if new_risk >= 55 else
                    "moderate" if new_risk >= 30 else "low"
                )
                scenario_corridors[code]["closure_pct"] = closure_pct
        
        # Price impact
        brent_delta = params.get("brent_price_delta_pct", 0)
        demand_increase_pct = params.get("demand_increase_pct", 0)
        
        # Supply reduction
        supply_reduction_pct = min(80, total_supply_impact_pct + demand_increase_pct * 0.1)
        
        # Refinery impact
        avg_util = sum(r["utilization_pct"] for r in self.refineries) / len(self.refineries)
        new_utilization = max(20, avg_util - supply_reduction_pct * 0.8)
        
        # SPR impact
        current_kbd = 4500  # India's daily consumption
        spr_fill_mmb = self.spr["total_capacity_mmb"] * (self.spr["current_fill_pct"] / 100)
        spr_release = params.get("spr_release_kbd", 0)
        deficit_kbd = current_kbd * (supply_reduction_pct / 100) - spr_release
        spr_days = spr_fill_mmb * 1000 / max(1, abs(deficit_kbd)) if deficit_kbd > 0 else 999
        
        # Economic impact
        brent_base = list(self.oil_prices.values())[0].get("price_usd", 82) if self.oil_prices else 82
        new_brent = brent_base * (1 + brent_delta / 100)
        daily_import_bn = current_kbd * new_brent / 1e6 * 365 / 365
        economic_impact = daily_import_bn * (supply_reduction_pct / 100) * 10
        
        return {
            "supply_reduction_pct": round(supply_reduction_pct, 1),
            "refinery_utilization_pct": round(new_utilization, 1),
            "spr_days_remaining": round(min(999, spr_days), 1),
            "price_increase_pct": round(brent_delta + supply_reduction_pct * 0.3, 1),
            "new_brent_price_usd": round(new_brent, 2),
            "economic_impact_bn_usd_daily": round(economic_impact, 2),
            "scenario_corridors": scenario_corridors,
            "affected_corridor_count": sum(1 for pct in closure_map.values() if pct > 0),
            "recommended_actions": self._get_scenario_actions(params, supply_reduction_pct, spr_days),
        }
    
    def _get_scenario_actions(self, params: Dict, supply_reduction: float, spr_days: float) -> List[str]:
        actions = []
        if params.get("hormuz_closure_pct", 0) > 20:
            actions.append("🚨 Activate emergency imports from US, Brazil, and West Africa")
        if params.get("bab_el_mandeb_closure_pct", 0) > 30 or params.get("red_sea_closure_pct", 0) > 30:
            actions.append("🔄 Reroute all Middle East shipments via Cape of Good Hope")
        if supply_reduction > 20:
            actions.append(f"🛢️ Release {min(500, int(supply_reduction * 15))} kbd from Strategic Petroleum Reserves")
        if supply_reduction > 40:
            actions.append("📋 Invoke national energy emergency protocols")
            actions.append("🤝 Activate bilateral emergency supply agreements with Gulf states")
        if spr_days < 15:
            actions.append(f"⚠️ SPR critically low ({spr_days:.0f} days) — initiate emergency procurement")
        if not actions:
            actions.append("✅ Minor disruption — continue monitoring with enhanced frequency")
        return actions

    def get_snapshot(self) -> Dict:
        """Return complete digital twin state."""
        corridor_list = list(self.corridors.values())
        avg_risk = sum(c.get("risk_score", 0) for c in corridor_list) / len(corridor_list) if corridor_list else 0
        
        # Health score (inverse of avg risk)
        health_score = round(100 - avg_risk, 1)
        
        return {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "mode": self.mode,
            "health_score": health_score,
            "corridors": corridor_list,
            "refineries": self.refineries,
            "spr": self.spr,
            "vessels": self.vessels,
            "oil_prices": self.oil_prices,
            "weather": self.weather,
            "alerts": self.alerts[:20],
            "alert_count": len(self.alerts),
            "active_alerts": sum(1 for a in self.alerts if a.get("is_active")),
            "critical_alerts": sum(1 for a in self.alerts if a.get("severity") == "critical"),
            "procurement_recommendation": self.procurement_recommendation,
            "last_updated": self.last_updated.isoformat(),
        }


# Global singleton instance
digital_twin = DigitalTwin()
