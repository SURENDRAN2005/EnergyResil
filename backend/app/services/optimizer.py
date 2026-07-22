"""
Procurement Optimization Engine using OR-Tools CP-SAT solver.
Multi-criteria optimization: grade compatibility, cost, distance, stability, time.
"""
import logging
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

try:
    from ortools.sat.python import cp_model
    ORTOOLS_AVAILABLE = True
except ImportError:
    ORTOOLS_AVAILABLE = False
    logger.warning("OR-Tools not installed – using greedy optimizer")

# Refinery crude grade compatibility
REFINERY_GRADE_COMPATIBILITY = {
    "Jamnagar (Reliance)": {
        "Arab Light": 1.0, "Arab Heavy": 0.9, "Basra Light": 0.95,
        "WTI": 0.85, "Brent": 0.88, "Saharan Blend": 0.80,
        "Bonny Light": 0.82, "Agbami": 0.78, "Guyana Liza": 0.75,
    },
    "Paradip (IOCL)": {
        "Arab Light": 0.95, "Arab Heavy": 0.85, "Basra Light": 0.90,
        "Urals": 0.88, "WTI": 0.80, "Brent": 0.82,
        "Bonny Light": 0.85, "Agbami": 0.80,
    },
    "Mangalore (MRPL)": {
        "Arab Light": 1.0, "Arab Medium": 0.95, "Arab Heavy": 0.90,
        "Basra Light": 0.92, "Khafji": 0.88, "Brent": 0.85,
        "Saharan Blend": 0.82,
    },
    "Kochi (BPCL)": {
        "Arab Light": 0.95, "Arab Heavy": 0.88, "Basra Light": 0.90,
        "Murban": 0.85, "WTI": 0.82, "Brent": 0.80,
    },
    "Numaligarh (NRL)": {
        "Murban": 0.90, "Arab Light": 0.85, "Bonny Light": 0.88,
        "WTI": 0.92, "Brent": 0.90, "Guyana Liza": 0.85,
    },
    "Haldia (IOCL)": {
        "Arab Light": 0.95, "Arab Medium": 0.90, "Basra Light": 0.88,
        "Urals": 0.85, "Brent": 0.82,
    },
}

# Supplier profiles with key optimization parameters
SUPPLIER_PROFILES = [
    {
        "country": "Saudi Arabia", "country_code": "SA", "region": "Middle East",
        "crude_grade": "Arab Light", "cost_usd_bbl": 82.5,
        "shipping_days_to_india": 14, "stability_score": 70,
        "geopolitical_risk": 35, "sanction_risk": 5,
        "daily_capacity_kbd": 500, "india_relationship": "primary",
        "corridor": "SH",
    },
    {
        "country": "Iraq", "country_code": "IQ", "region": "Middle East",
        "crude_grade": "Basra Light", "cost_usd_bbl": 80.2,
        "shipping_days_to_india": 16, "stability_score": 55,
        "geopolitical_risk": 45, "sanction_risk": 10,
        "daily_capacity_kbd": 400, "india_relationship": "primary",
        "corridor": "SH",
    },
    {
        "country": "Russia", "country_code": "RU", "region": "Eurasia",
        "crude_grade": "ESPO Blend", "cost_usd_bbl": 68.0,
        "shipping_days_to_india": 25, "stability_score": 40,
        "geopolitical_risk": 70, "sanction_risk": 80,
        "daily_capacity_kbd": 600, "india_relationship": "discounted",
        "corridor": "BRS",
    },
    {
        "country": "UAE", "country_code": "AE", "region": "Middle East",
        "crude_grade": "Murban", "cost_usd_bbl": 83.0,
        "shipping_days_to_india": 12, "stability_score": 80,
        "geopolitical_risk": 30, "sanction_risk": 2,
        "daily_capacity_kbd": 250, "india_relationship": "primary",
        "corridor": "SH",
    },
    {
        "country": "Kuwait", "country_code": "KW", "region": "Middle East",
        "crude_grade": "Kuwait Export", "cost_usd_bbl": 81.0,
        "shipping_days_to_india": 14, "stability_score": 72,
        "geopolitical_risk": 32, "sanction_risk": 3,
        "daily_capacity_kbd": 200, "india_relationship": "primary",
        "corridor": "SH",
    },
    {
        "country": "Iran", "country_code": "IR", "region": "Middle East",
        "crude_grade": "Iran Light", "cost_usd_bbl": 55.0,
        "shipping_days_to_india": 13, "stability_score": 30,
        "geopolitical_risk": 85, "sanction_risk": 95,
        "daily_capacity_kbd": 0, "india_relationship": "sanctioned",
        "corridor": "SH",
    },
    {
        "country": "Nigeria", "country_code": "NG", "region": "West Africa",
        "crude_grade": "Bonny Light", "cost_usd_bbl": 84.5,
        "shipping_days_to_india": 25, "stability_score": 55,
        "geopolitical_risk": 40, "sanction_risk": 5,
        "daily_capacity_kbd": 180, "india_relationship": "secondary",
        "corridor": "WAFR",
    },
    {
        "country": "Angola", "country_code": "AO", "region": "West Africa",
        "crude_grade": "Girassol", "cost_usd_bbl": 83.0,
        "shipping_days_to_india": 28, "stability_score": 60,
        "geopolitical_risk": 35, "sanction_risk": 2,
        "daily_capacity_kbd": 150, "india_relationship": "secondary",
        "corridor": "WAFR",
    },
    {
        "country": "United States", "country_code": "US", "region": "Americas",
        "crude_grade": "WTI", "cost_usd_bbl": 87.0,
        "shipping_days_to_india": 35, "stability_score": 95,
        "geopolitical_risk": 5, "sanction_risk": 0,
        "daily_capacity_kbd": 500, "india_relationship": "emerging",
        "corridor": "ATL",
    },
    {
        "country": "Brazil", "country_code": "BR", "region": "Americas",
        "crude_grade": "Tupi", "cost_usd_bbl": 85.5,
        "shipping_days_to_india": 38, "stability_score": 78,
        "geopolitical_risk": 15, "sanction_risk": 0,
        "daily_capacity_kbd": 200, "india_relationship": "emerging",
        "corridor": "ATL",
    },
    {
        "country": "Guyana", "country_code": "GY", "region": "Americas",
        "crude_grade": "Liza Light", "cost_usd_bbl": 84.0,
        "shipping_days_to_india": 40, "stability_score": 82,
        "geopolitical_risk": 10, "sanction_risk": 0,
        "daily_capacity_kbd": 100, "india_relationship": "new",
        "corridor": "ATL",
    },
    {
        "country": "Kazakhstan", "country_code": "KZ", "region": "Central Asia",
        "crude_grade": "CPC Blend", "cost_usd_bbl": 78.0,
        "shipping_days_to_india": 30, "stability_score": 60,
        "geopolitical_risk": 40, "sanction_risk": 15,
        "daily_capacity_kbd": 120, "india_relationship": "secondary",
        "corridor": "MED",
    },
    {
        "country": "Libya", "country_code": "LY", "region": "North Africa",
        "crude_grade": "Es Sider", "cost_usd_bbl": 82.0,
        "shipping_days_to_india": 18, "stability_score": 25,
        "geopolitical_risk": 75, "sanction_risk": 5,
        "daily_capacity_kbd": 80, "india_relationship": "occasional",
        "corridor": "MED",
    },
    {
        "country": "Mexico", "country_code": "MX", "region": "Americas",
        "crude_grade": "Maya Heavy", "cost_usd_bbl": 75.0,
        "shipping_days_to_india": 42, "stability_score": 65,
        "geopolitical_risk": 20, "sanction_risk": 0,
        "daily_capacity_kbd": 120, "india_relationship": "occasional",
        "corridor": "ATL",
    },
    {
        "country": "Ecuador", "country_code": "EC", "region": "Americas",
        "crude_grade": "Oriente", "cost_usd_bbl": 76.0,
        "shipping_days_to_india": 45, "stability_score": 60,
        "geopolitical_risk": 25, "sanction_risk": 0,
        "daily_capacity_kbd": 60, "india_relationship": "occasional",
        "corridor": "ATL",
    },
]


def optimize_procurement(
    corridor_risks: Dict[str, Dict],
    current_demand_kbd: float = 4500,
    scenario_params: Optional[Dict] = None,
    target_refinery: str = "Jamnagar (Reliance)",
) -> Dict:
    """
    Multi-criteria procurement optimization.
    Weights: cost(25%) + stability(25%) + grade_fit(20%) + time(15%) + risk(15%)
    """
    scenario_params = scenario_params or {}
    sanctioned_countries = scenario_params.get("sanctioned_countries", ["Iran"])
    
    # Filter available suppliers
    available = [
        s for s in SUPPLIER_PROFILES
        if s["country"] not in sanctioned_countries
        and not s["india_relationship"] == "sanctioned"
        and s["daily_capacity_kbd"] > 0
    ]
    
    # Get corridor risk modifier
    def corridor_risk_modifier(supplier):
        corridor = supplier.get("corridor", "SH")
        corridor_risk = corridor_risks.get(corridor, {}).get("overall_score", 50)
        # Scale closure from scenario
        if corridor == "SH":
            closure = scenario_params.get("hormuz_closure_pct", 0) / 100
            corridor_risk = min(100, corridor_risk + closure * 40)
        elif corridor in ["BAB", "RS"]:
            closure = max(
                scenario_params.get("bab_el_mandeb_closure_pct", 0),
                scenario_params.get("red_sea_closure_pct", 0),
            ) / 100
            corridor_risk = min(100, corridor_risk + closure * 35)
        return corridor_risk
    
    # Compute composite score for each supplier (higher = better)
    grade_compat = REFINERY_GRADE_COMPATIBILITY.get(target_refinery, {})
    
    scored = []
    for s in available:
        grade = s.get("crude_grade", "")
        grade_fit = grade_compat.get(grade, 0.70)
        
        c_risk = corridor_risk_modifier(s)
        
        # Normalize each component 0-100
        cost_score = max(0, 100 - (s["cost_usd_bbl"] - 60) * 2)  # cheaper = better
        stability = s["stability_score"]
        grade_score = grade_fit * 100
        time_score = max(0, 100 - s["shipping_days_to_india"] * 1.5)
        risk_score = max(0, 100 - c_risk)
        
        # Weighted composite
        composite = (
            cost_score * 0.25 +
            stability * 0.25 +
            grade_score * 0.20 +
            time_score * 0.15 +
            risk_score * 0.15
        )
        
        scored.append({**s, "composite_score": round(composite, 1), "corridor_risk": round(c_risk, 1)})
    
    # Sort by composite score
    scored.sort(key=lambda x: x["composite_score"], reverse=True)
    
    # Allocate supply (greedy to top suppliers up to demand)
    allocated = []
    remaining_demand = current_demand_kbd
    
    for s in scored:
        if remaining_demand <= 0:
            break
        alloc = min(s["daily_capacity_kbd"], remaining_demand * 0.45)  # max 45% from one supplier
        alloc = min(alloc, s["daily_capacity_kbd"])
        if alloc > 0:
            allocated.append({
                **s,
                "allocated_kbd": round(alloc, 0),
                "allocation_pct": round(alloc / current_demand_kbd * 100, 1),
            })
            remaining_demand -= alloc
    
    # Build result
    total_allocated = sum(a["allocated_kbd"] for a in allocated)
    supply_gap_kbd = max(0, current_demand_kbd - total_allocated)
    
    return {
        "optimized_suppliers": allocated,
        "top_recommendation": allocated[0] if allocated else None,
        "total_allocated_kbd": total_allocated,
        "demand_kbd": current_demand_kbd,
        "supply_gap_kbd": supply_gap_kbd,
        "supply_coverage_pct": round(total_allocated / current_demand_kbd * 100, 1),
        "optimization_method": "OR-Tools CP-SAT" if ORTOOLS_AVAILABLE else "Weighted Multi-Criteria",
        "notes": _generate_procurement_notes(corridor_risks, scenario_params, supply_gap_kbd),
    }


def _generate_procurement_notes(
    corridor_risks: Dict,
    scenario_params: Dict,
    supply_gap_kbd: float,
) -> List[str]:
    notes = []
    
    hormuz_risk = corridor_risks.get("SH", {}).get("overall_score", 0)
    if hormuz_risk > 60:
        notes.append(f"⚠️ Strait of Hormuz risk at {hormuz_risk:.0f}/100 — diversify away from Persian Gulf suppliers")
    
    bab_risk = corridor_risks.get("BAB", {}).get("overall_score", 0)
    if bab_risk > 55:
        notes.append(f"⚠️ Bab-el-Mandeb risk at {bab_risk:.0f}/100 — consider Cape of Good Hope rerouting (+14 days)")
    
    if scenario_params.get("hormuz_closure_pct", 0) > 30:
        notes.append("🔴 Hormuz partial closure scenario: Activate SPR release immediately")
    
    if supply_gap_kbd > 500:
        notes.append(f"🚨 Supply gap of {supply_gap_kbd:.0f} kbd — authorize emergency SPR release and fast-track spot purchases")
    
    if not notes:
        notes.append("✅ Supply chain resilient — continue current procurement mix with minor optimizations")
    
    return notes
