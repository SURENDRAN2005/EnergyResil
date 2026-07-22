"""
AI Risk Intelligence Engine using Google Gemini API.
Analyzes news articles to extract geopolitical events and assess corridor risk.
"""
import logging
import json
import re
from typing import List, Dict, Optional
from app.config import settings

logger = logging.getLogger(__name__)

# Try to import Gemini via LangChain
try:
    from langchain_google_genai import ChatGoogleGenerativeAI
    GEMINI_AVAILABLE = bool(settings.GEMINI_API_KEY)
    if GEMINI_AVAILABLE:
        try:
            _model = ChatGoogleGenerativeAI(
                model="gemini-1.5-flash",
                google_api_key=settings.GEMINI_API_KEY,
                temperature=0.2
            )
        except Exception:
            _model = None
            GEMINI_AVAILABLE = False
    else:
        _model = None
except ImportError:
    GEMINI_AVAILABLE = False
    _model = None
    logger.warning("langchain-google-genai not installed")

CORRIDOR_KEYWORDS = {
    "SH": ["Strait of Hormuz", "Hormuz", "Persian Gulf", "Iran", "IRGC"],
    "BAB": ["Bab-el-Mandeb", "Bab el Mandeb", "Houthi", "Yemen", "Gulf of Aden"],
    "RS": ["Red Sea", "Yemen attack", "shipping attack"],
    "SC": ["Suez Canal", "Egypt", "canal blockage"],
    "CGH": ["Cape of Good Hope", "South Africa", "rerouting", "around Africa"],
    "MED": ["Mediterranean", "Libya", "Algeria"],
    "WAFR": ["West Africa", "Nigeria", "Angola", "Guinea"],
    "BRS": ["Black Sea", "Russia", "Novorossiysk", "Ukraine"],
}

SEVERITY_MAP = {
    "war": "critical",
    "attack": "critical",
    "explosion": "critical",
    "sanctions": "high",
    "military": "high",
    "conflict": "high",
    "piracy": "moderate",
    "weather": "moderate",
    "disruption": "moderate",
    "closure": "high",
    "accident": "moderate",
}


async def analyze_news_with_ai(articles: List[Dict]) -> List[Dict]:
    """
    Use Gemini to analyze news articles and extract structured geopolitical events.
    Falls back to keyword-based rule extraction if Gemini unavailable.
    """
    if GEMINI_AVAILABLE and _model and articles:
        return await _analyze_with_gemini(articles)
    return _analyze_with_rules(articles)


async def _analyze_with_gemini(articles: List[Dict]) -> List[Dict]:
    """LangChain-powered news analysis."""
    from langchain_core.output_parsers import JsonOutputParser
    from langchain_core.prompts import PromptTemplate
    from pydantic import BaseModel
    
    class ArticleAnalysis(BaseModel):
        event_type: str
        severity: str
        affected_corridors: List[str]
        affected_countries: List[str]
        risk_score_impact: float
        summary: str
        confidence: float
        
    class BatchAnalysis(BaseModel):
        results: List[ArticleAnalysis]
        
    parser = JsonOutputParser(pydantic_object=BatchAnalysis)
    
    prompt = PromptTemplate(
        template="""You are an expert geopolitical risk analyst specializing in global crude oil supply chains.

Analyze the following news articles and extract structured risk information for each article.

{format_instructions}

Articles:
{texts}""",
        input_variables=["texts"],
        partial_variables={"format_instructions": parser.get_format_instructions()}
    )
    
    chain = prompt | _model | parser
    
    results = []
    batch_size = 5
    for i in range(0, len(articles), batch_size):
        batch = articles[i:i+batch_size]
        texts = "\n---\n".join([
            f"Article {j+1}:\nTitle: {a.get('title','')}\nDescription: {a.get('description','')}"
            for j, a in enumerate(batch)
        ])
        
        try:
            parsed = await chain.ainvoke({"texts": texts})
            parsed_list = parsed.get("results", [])
            for j, item in enumerate(parsed_list):
                if j < len(batch):
                    item["article"] = batch[j]
                    results.append(item)
        except Exception as e:
            logger.error(f"LangChain Gemini analysis failed: {e}")
            results.extend(_analyze_with_rules(batch))
    
    return results


def _analyze_with_rules(articles: List[Dict]) -> List[Dict]:
    """Keyword-based rule extraction as Gemini fallback."""
    results = []
    for article in articles:
        text = f"{article.get('title','')} {article.get('description','')}".lower()
        
        # Detect event type
        event_type = "neutral"
        severity = "info"
        risk_impact = 0
        
        for event, sev in [
            ("war", "critical"), ("attack", "critical"), ("missile", "critical"),
            ("sanction", "high"), ("military exercise", "high"), ("conflict", "high"),
            ("piracy", "moderate"), ("storm", "moderate"), ("cyclone", "moderate"),
            ("accident", "moderate"), ("closure", "high"), ("disruption", "moderate"),
        ]:
            if event in text:
                event_type = event.replace(" ", "_")
                severity = sev
                risk_impact = {"critical": 35, "high": 20, "moderate": 10, "low": 5, "info": 0}[sev]
                break
        
        # Check for positive events
        for positive in ["ceasefire", "deal", "increase production", "restored", "resumed"]:
            if positive in text:
                event_type = "supply_restoration"
                severity = "low"
                risk_impact = -10
                break
        
        # Detect affected corridors
        affected_corridors = []
        for code, keywords in CORRIDOR_KEYWORDS.items():
            if any(kw.lower() in text for kw in keywords):
                affected_corridors.append(code)
        
        results.append({
            "event_type": event_type,
            "severity": severity,
            "affected_corridors": affected_corridors or ["ALL"],
            "affected_countries": [],
            "risk_score_impact": risk_impact,
            "summary": article.get("description", article.get("title", ""))[:200],
            "confidence": 0.7,
            "article": article,
        })
    
    return results


async def compute_corridor_risk_scores(
    analyzed_events: List[Dict],
    weather_data: Dict,
    base_scores: Dict[str, float],
) -> Dict[str, Dict]:
    """
    Compute overall risk score (0-100) for each corridor.
    Combines: news events (40%) + weather (20%) + base geopolitical (40%).
    """
    corridor_scores = {}
    corridor_events: Dict[str, List] = {c: [] for c in base_scores}
    
    # Group events by corridor
    for event in analyzed_events:
        for corridor in event.get("affected_corridors", []):
            if corridor == "ALL":
                for c in corridor_events:
                    corridor_events[c].append(event)
            elif corridor in corridor_events:
                corridor_events[corridor].append(event)
    
    # Weather risk mapping
    corridor_weather_map = {
        "SH": "Arabian Sea",
        "BAB": "Gulf of Aden",
        "RS": "Red Sea",
        "SC": "Red Sea",
        "CGH": "Cape of Good Hope",
        "MED": "Arabian Sea",
        "WAFR": "Indian Ocean",
        "BRS": "Arabian Sea",
    }
    
    for corridor_code, base_score in base_scores.items():
        events = corridor_events.get(corridor_code, [])
        
        # News risk component (0-40 points)
        news_risk = min(40, sum(e.get("risk_score_impact", 0) for e in events))
        news_risk = max(-15, news_risk)
        
        # Weather risk component (0-20 points)
        weather_region = corridor_weather_map.get(corridor_code, "Arabian Sea")
        weather_info = weather_data.get(weather_region, {})
        weather_risk = min(20, weather_info.get("risk_contribution", 5) * 0.4)
        
        # Combined score using Scikit-learn ML predictor
        try:
            from app.services.ml_predictor import ml_predictor
            total = ml_predictor.predict_risk({
                "geo_intensity": base_score,
                "weather_sev": weather_info.get("risk_contribution", 5) * 10,  # scale 0-10 to 0-100
                "news_sentiment": max(0, news_risk * 2.5),  # scale to positive
                "congestion": 200,  # placeholder
                "historical_incidents": len(events)
            })
        except Exception as e:
            logger.warning(f"ML predictor failed: {e}. Falling back to heuristic.")
            total = base_score * 0.4 + news_risk + weather_risk
            
        total = max(0, min(100, total))
        if total >= 75:
            level = "severe"
        elif total >= 55:
            level = "high"
        elif total >= 30:
            level = "moderate"
        else:
            level = "low"
        
        # Extract triggering events
        triggers = [
            e.get("summary", "")[:100] for e in events
            if e.get("severity") in ["critical", "high"]
        ][:3]
        
        corridor_scores[corridor_code] = {
            "overall_score": round(total, 1),
            "geopolitical_score": round(base_score * 0.4, 1),
            "weather_score": round(weather_risk, 1),
            "news_sentiment_score": round(news_risk, 1),
            "risk_level": level,
            "triggering_events": triggers,
            "confidence": 0.82,
            "predicted_delay_hours": round(total * 0.5, 1),
            "predicted_cost_increase_pct": round(total * 0.15, 1),
        }
    
    return corridor_scores


async def generate_procurement_recommendation(
    corridor_risks: Dict[str, Dict],
    suppliers: List[Dict],
    scenario_params: Optional[Dict] = None,
) -> Dict:
    """
    Use Gemini to generate natural-language procurement recommendations.
    """
    high_risk_corridors = [
        c for c, d in corridor_risks.items()
        if d.get("overall_score", 0) > 50
    ]
    
    if not high_risk_corridors:
        return {
            "recommendation": "Current supply chain conditions are stable. Maintain existing procurement mix.",
            "confidence": 0.90,
            "actions": [],
        }
    
    if GEMINI_AVAILABLE and _model:
        from langchain_core.output_parsers import JsonOutputParser
        from langchain_core.prompts import PromptTemplate
        from pydantic import BaseModel
        
        class ProcurementRec(BaseModel):
            recommendation: str
            immediate_actions: List[str]
            supplier_shifts: Dict[str, float]
            route_changes: List[str]
            spr_action: str
            economic_impact_bn_usd: float
            confidence: float
            
        parser = JsonOutputParser(pydantic_object=ProcurementRec)
        
        prompt = PromptTemplate(
            template="""You are India's Chief Energy Security Advisor. 
        
High-risk shipping corridors detected: {corridors}
Corridor risk scores: {scores}
Available alternative suppliers: {suppliers}
Scenario parameters (if any): {params}

{format_instructions}""",
            input_variables=["corridors", "scores", "suppliers", "params"],
            partial_variables={"format_instructions": parser.get_format_instructions()}
        )
        
        chain = prompt | _model | parser
        
        try:
            parsed = await chain.ainvoke({
                "corridors": ', '.join(high_risk_corridors),
                "scores": json.dumps({c: corridor_risks[c]['overall_score'] for c in high_risk_corridors}),
                "suppliers": json.dumps([s.get('country') for s in suppliers[:8]]),
                "params": json.dumps(scenario_params or {})
            })
            return parsed
        except Exception as e:
            logger.error(f"LangChain Gemini recommendation failed: {e}")
    
    # Rule-based fallback
    actions = []
    if "SH" in high_risk_corridors:
        actions.append("Increase imports from US, Brazil, West Africa to reduce Hormuz dependency")
        actions.append("Activate SPR release of 300 kbd to buffer 10-day supply")
    if "BAB" in high_risk_corridors or "RS" in high_risk_corridors:
        actions.append("Reroute remaining Middle East shipments via Cape of Good Hope")
        actions.append("Negotiate emergency supply agreements with Saudi Arabia for direct Gulf-India routing")
    if "SC" in high_risk_corridors:
        actions.append("Pre-position additional crude volumes at Paradip and Haldia ports")
    
    return {
        "recommendation": f"Critical risk detected in {', '.join(high_risk_corridors)}. Immediate diversification required.",
        "immediate_actions": actions or ["Monitor situation and prepare contingency sourcing"],
        "supplier_shifts": {"United States": 15, "Brazil": 10, "Nigeria": 8},
        "route_changes": ["Reroute via Cape of Good Hope", "Use direct Arabian Sea routes"],
        "spr_action": "Release 300 kbd from Visakhapatnam and Mangalore facilities",
        "economic_impact_bn_usd": round(len(high_risk_corridors) * 0.8, 2),
        "confidence": 0.78,
    }
