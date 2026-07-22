"""
Data ingestion service.
Fetches from NewsAPI, Alpha Vantage (oil prices), OpenWeather, and simulates AIS data.
Falls back to realistic simulated data if API keys are missing.
"""
import asyncio
import logging
import random
import math
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Optional
import httpx
from app.config import settings

logger = logging.getLogger(__name__)

# ─── NewsAPI ────────────────────────────────────────────────────────────────

GEOPOLITICAL_KEYWORDS = [
    "oil tanker attack", "Strait of Hormuz", "Bab-el-Mandeb", "Red Sea attack",
    "Suez Canal", "Yemen Houthi", "Iran sanctions", "OPEC cut", "crude oil disruption",
    "shipping attack", "piracy Gulf of Aden", "oil embargo", "energy sanctions",
    "oil production cut", "refinery attack", "crude oil supply"
]


async def fetch_geopolitical_news(limit: int = 20) -> List[Dict]:
    """Fetch news articles from NewsAPI or return realistic simulated data."""
    if not settings.NEWS_API_KEY:
        logger.warning("NEWS_API_KEY not set – using simulated news data")
        return _generate_simulated_news(limit)

    articles = []
    async with httpx.AsyncClient(timeout=15.0) as client:
        for keyword in GEOPOLITICAL_KEYWORDS[:5]:  # limit API calls
            try:
                resp = await client.get(
                    "https://newsapi.org/v2/everything",
                    params={
                        "q": keyword,
                        "apiKey": settings.NEWS_API_KEY,
                        "language": "en",
                        "sortBy": "publishedAt",
                        "pageSize": 5,
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    articles.extend(data.get("articles", []))
            except Exception as e:
                logger.error(f"NewsAPI error for '{keyword}': {e}")

    if not articles:
        return _generate_simulated_news(limit)

    # Deduplicate
    seen = set()
    unique = []
    for a in articles:
        url = a.get("url", "")
        if url not in seen:
            seen.add(url)
            unique.append({
                "title": a.get("title", ""),
                "description": a.get("description", ""),
                "content": a.get("content", ""),
                "url": url,
                "source": a.get("source", {}).get("name", "Unknown"),
                "published_at": a.get("publishedAt", ""),
            })
    return unique[:limit]


def _generate_simulated_news(limit: int = 20) -> List[Dict]:
    """Generate realistic simulated news for demo purposes."""
    templates = [
        {
            "title": "Houthi Forces Launch Drone Attack on Oil Tanker in Red Sea",
            "description": "Houthi militants targeted a VLCC tanker carrying 2 million barrels of Saudi crude near the Bab-el-Mandeb strait, causing rerouting through Cape of Good Hope.",
            "severity": "critical", "corridor": "BAB", "event_type": "attack",
            "url": "https://simulated.news/houthi-attack-1",
        },
        {
            "title": "US Imposes New Sanctions on Iranian Oil Exports",
            "description": "The United States Treasury Department announced sweeping new sanctions targeting Iranian crude oil exports, affecting 1.5 million barrels per day.",
            "severity": "high", "corridor": "SH", "event_type": "sanction",
            "url": "https://simulated.news/iran-sanctions-1",
        },
        {
            "title": "Strait of Hormuz Sees Increased Iranian Naval Activity",
            "description": "Iran's Islamic Revolutionary Guard Corps conducted naval exercises near the Strait of Hormuz, causing temporary slowdown in tanker traffic.",
            "severity": "high", "corridor": "SH", "event_type": "military",
            "url": "https://simulated.news/hormuz-naval-1",
        },
        {
            "title": "OPEC+ Agrees to Additional 500,000 bpd Production Cut",
            "description": "OPEC+ members agreed to voluntary additional production cuts starting next month, pushing Brent crude above $90 per barrel.",
            "severity": "moderate", "corridor": "ALL", "event_type": "production_cut",
            "url": "https://simulated.news/opec-cut-1",
        },
        {
            "title": "Suez Canal Authority Reports Container Ship Grounding",
            "description": "A large container vessel ran aground in the Suez Canal's southern section, causing a 6-hour delay for tanker traffic.",
            "severity": "moderate", "corridor": "SC", "event_type": "accident",
            "url": "https://simulated.news/suez-grounding-1",
        },
        {
            "title": "Russia Crude Oil Exports Decline Amid Tighter Western Sanctions",
            "description": "Russian crude oil exports fell to lowest levels in 18 months as tighter G7 price cap enforcement reduces buyers.",
            "severity": "moderate", "corridor": "BRS", "event_type": "sanction",
            "url": "https://simulated.news/russia-sanctions-1",
        },
        {
            "title": "Yemen Ceasefire Talks Collapse, Red Sea Attacks Resume",
            "description": "Peace negotiations between warring Yemeni factions collapsed, with Houthi forces pledging to resume attacks on Israel-linked shipping in the Red Sea.",
            "severity": "high", "corridor": "RS", "event_type": "conflict",
            "url": "https://simulated.news/yemen-ceasefire-1",
        },
        {
            "title": "India Secures Alternative Crude Supply Deal with Guyana",
            "description": "Indian Oil Corporation signed a 5-year agreement to import Guyana's Stabroek block crude, diversifying supply away from Middle East.",
            "severity": "low", "corridor": "ATL", "event_type": "supply_deal",
            "url": "https://simulated.news/india-guyana-1",
        },
        {
            "title": "Tropical Cyclone Threatens Arabian Sea Shipping Routes",
            "description": "A Category 3 cyclone is developing in the Arabian Sea, expected to disrupt tanker traffic between the Persian Gulf and Indian ports.",
            "severity": "moderate", "corridor": "SH", "event_type": "weather",
            "url": "https://simulated.news/cyclone-arabian-1",
        },
        {
            "title": "Saudi Arabia Confirms Oil Production Capacity Expansion",
            "description": "Saudi Aramco confirmed expansion of its production capacity to 12.5 million bpd, easing global supply concerns.",
            "severity": "low", "corridor": "SH", "event_type": "supply_increase",
            "url": "https://simulated.news/saudi-expansion-1",
        },
        {
            "title": "Piracy Incident Reported Near Gulf of Aden",
            "description": "Armed pirates boarded a product tanker near the Gulf of Aden, with the crew repelling the attack using water cannons.",
            "severity": "moderate", "corridor": "BAB", "event_type": "piracy",
            "url": "https://simulated.news/piracy-aden-1",
        },
        {
            "title": "Iraq-Kurdistan Oil Pipeline Resumes Operations After Maintenance",
            "description": "The Kirkuk-Ceyhan pipeline resumed full operations after 3-week maintenance shutdown, restoring 400,000 bpd of export capacity.",
            "severity": "low", "corridor": "MED", "event_type": "supply_restoration",
            "url": "https://simulated.news/iraq-pipeline-1",
        },
        {
            "title": "Iran Nuclear Talks Stall, Oil Markets Brace for Impact",
            "description": "JCPOA negotiations have stalled indefinitely, removing prospects for Iranian oil returning to global markets and keeping Strait of Hormuz risk elevated.",
            "severity": "high", "corridor": "SH", "event_type": "diplomatic",
            "url": "https://simulated.news/iran-nuclear-1",
        },
        {
            "title": "India's Strategic Petroleum Reserve Reaches 65% Capacity",
            "description": "India's SPR facilities in Visakhapatnam, Mangalore, and Padur collectively hold 65% of capacity, providing approximately 9.5 days of consumption buffer.",
            "severity": "low", "corridor": "ALL", "event_type": "reserve_update",
            "url": "https://simulated.news/india-spr-1",
        },
        {
            "title": "Nigerian Oil Production Hits 2-Year High on Reduced Pipeline Theft",
            "description": "Nigeria's oil output rose to 1.6 million bpd as government anti-theft measures reduce pipeline vandalism in the Niger Delta.",
            "severity": "low", "corridor": "WAFR", "event_type": "supply_increase",
            "url": "https://simulated.news/nigeria-output-1",
        },
    ]

    result = []
    now = datetime.now(timezone.utc)
    for i, t in enumerate(templates[:limit]):
        result.append({
            "title": t["title"],
            "description": t["description"],
            "content": t["description"],
            "url": t.get("url", f"https://simulated.news/{i}"),
            "source": "Simulated Intelligence Feed",
            "published_at": (now - timedelta(hours=random.randint(1, 72))).isoformat(),
            "_meta": {
                "severity": t["severity"],
                "corridor": t["corridor"],
                "event_type": t["event_type"],
            }
        })
    random.shuffle(result)
    return result[:limit]


# ─── Oil Prices ─────────────────────────────────────────────────────────────

async def fetch_oil_prices() -> List[Dict]:
    """Fetch Brent & WTI prices from Alpha Vantage or EIA. Falls back to simulation."""
    if settings.ALPHA_VANTAGE_KEY:
        return await _fetch_alpha_vantage_prices()
    logger.warning("Oil price API key not set – using simulated prices")
    return _generate_simulated_prices()


async def _fetch_alpha_vantage_prices() -> List[Dict]:
    commodities = {
        "BRENT": "BRENT",
        "WTI": "WTI",
        "NATURAL_GAS": "NATURAL_GAS",
    }
    results = []
    async with httpx.AsyncClient(timeout=15.0) as client:
        for name, symbol in commodities.items():
            try:
                resp = await client.get(
                    "https://www.alphavantage.co/query",
                    params={
                        "function": "BRENT" if name == "BRENT" else ("WTI" if name == "WTI" else "NATURAL_GAS"),
                        "interval": "daily",
                        "apikey": settings.ALPHA_VANTAGE_KEY,
                    }
                )
                if resp.status_code == 200:
                    data = resp.json()
                    items = list(data.get("data", []))
                    if items:
                        latest = items[0]
                        prev = items[1] if len(items) > 1 else latest
                        price = float(latest.get("value", 80))
                        prev_price = float(prev.get("value", 80))
                        results.append({
                            "commodity": name,
                            "price_usd": price,
                            "change_24h": round(price - prev_price, 2),
                            "change_pct_24h": round((price - prev_price) / prev_price * 100, 2),
                            "source": "Alpha Vantage",
                        })
            except Exception as e:
                logger.error(f"Alpha Vantage error for {name}: {e}")

    if not results:
        return _generate_simulated_prices()
    return results


def _generate_simulated_prices() -> List[Dict]:
    """Generate realistic oil prices with market-like volatility."""
    base_prices = {"BRENT": 82.45, "WTI": 78.30, "OPEC_BASKET": 80.12, "DUBAI": 81.05}
    result = []
    for commodity, base in base_prices.items():
        change = random.uniform(-2.5, 3.0)
        price = round(base + change, 2)
        result.append({
            "commodity": commodity,
            "price_usd": price,
            "change_24h": round(change, 2),
            "change_pct_24h": round(change / base * 100, 2),
            "high_24h": round(price + random.uniform(0.3, 1.5), 2),
            "low_24h": round(price - random.uniform(0.3, 1.5), 2),
            "source": "Simulated Market Data",
        })
    return result


# ─── Weather (Maritime) ─────────────────────────────────────────────────────

MARITIME_REGIONS = {
    "Arabian Sea": {"lat": 17.0, "lon": 63.0},
    "Red Sea": {"lat": 20.0, "lon": 38.0},
    "Gulf of Aden": {"lat": 12.5, "lon": 46.0},
    "Persian Gulf": {"lat": 26.5, "lon": 53.0},
    "Indian Ocean": {"lat": -10.0, "lon": 75.0},
    "Cape of Good Hope": {"lat": -34.0, "lon": 18.0},
}


async def fetch_maritime_weather() -> Dict[str, Dict]:
    """Fetch weather for key maritime regions."""
    if not settings.OPENWEATHER_API_KEY:
        logger.warning("OPENWEATHER_API_KEY not set – using simulated weather")
        return _generate_simulated_weather()

    results = {}
    async with httpx.AsyncClient(timeout=15.0) as client:
        for region, coords in MARITIME_REGIONS.items():
            try:
                resp = await client.get(
                    "https://api.openweathermap.org/data/2.5/weather",
                    params={
                        "lat": coords["lat"],
                        "lon": coords["lon"],
                        "appid": settings.OPENWEATHER_API_KEY,
                        "units": "metric",
                    }
                )
                if resp.status_code == 200:
                    data = resp.json()
                    wind_speed = data.get("wind", {}).get("speed", 5)
                    results[region] = {
                        "wind_speed_ms": wind_speed,
                        "wind_beaufort": _beaufort(wind_speed),
                        "visibility_m": data.get("visibility", 10000),
                        "weather_main": data.get("weather", [{}])[0].get("main", "Clear"),
                        "risk_contribution": min(100, wind_speed * 3),
                    }
            except Exception as e:
                logger.error(f"OpenWeather error for {region}: {e}")

    if not results:
        return _generate_simulated_weather()
    return results


def _beaufort(wind_ms: float) -> int:
    """Convert m/s to Beaufort scale."""
    thresholds = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]
    for i, t in enumerate(thresholds):
        if wind_ms < t:
            return i
    return 12


def _generate_simulated_weather() -> Dict[str, Dict]:
    weather_conditions = ["Clear", "Clouds", "Rain", "Thunderstorm", "Fog", "Drizzle"]
    results = {}
    for region in MARITIME_REGIONS:
        wind = random.uniform(3, 25)
        is_severe = region in ["Arabian Sea", "Cape of Good Hope"] and random.random() < 0.2
        if is_severe:
            wind = random.uniform(18, 35)
        results[region] = {
            "wind_speed_ms": round(wind, 1),
            "wind_beaufort": _beaufort(wind),
            "visibility_m": random.randint(2000, 10000),
            "weather_main": random.choice(weather_conditions) if not is_severe else "Thunderstorm",
            "risk_contribution": round(min(100, wind * 3), 1),
        }
    return results


# ─── Simulated AIS Vessel Data ───────────────────────────────────────────────

CORRIDOR_ROUTES = {
    "SH": [  # Strait of Hormuz → Indian Ocean
        (26.6, 56.2), (23.5, 60.0), (20.0, 63.0), (15.0, 65.0), (12.0, 68.0),
    ],
    "BAB": [  # Bab-el-Mandeb → Indian Ocean
        (12.5, 43.5), (11.0, 48.0), (10.0, 52.0), (9.0, 58.0), (10.0, 65.0),
    ],
    "SC": [  # Suez Canal → Red Sea
        (30.0, 32.6), (27.0, 34.0), (23.0, 37.0), (17.0, 41.0), (13.0, 43.5),
    ],
    "CGH": [  # Cape of Good Hope
        (-34.0, 18.4), (-28.0, 32.0), (-22.0, 38.0), (-15.0, 42.0), (-8.0, 45.0),
    ],
    "RS": [  # Red Sea
        (22.0, 38.0), (18.0, 39.5), (14.0, 42.0), (12.5, 43.5),
    ],
}

VESSEL_NAMES = [
    "Jamnagar Spirit", "Mumbai Voyager", "Chennai Star", "Reliance Mariner",
    "HPCL Pioneer", "BPCL Explorer", "IOCL Triumph", "Mangalore Pride",
    "Paradip Navigator", "Kochi Fortune", "Bharat Sovereign", "India Gateway",
    "Haldia Carrier", "Numaligarh Trader", "Baroda Horizon"
]


def generate_vessel_positions(count: int = 15) -> List[Dict]:
    """Generate realistic oil tanker position data."""
    corridors = list(CORRIDOR_ROUTES.keys())
    vessels = []
    
    for i in range(count):
        corridor_code = corridors[i % len(corridors)]
        waypoints = CORRIDOR_ROUTES[corridor_code]
        
        # Pick a random position along the route
        wp_idx = random.randint(0, len(waypoints) - 2)
        lat1, lon1 = waypoints[wp_idx]
        lat2, lon2 = waypoints[wp_idx + 1]
        t = random.random()
        lat = lat1 + t * (lat2 - lat1) + random.uniform(-0.5, 0.5)
        lon = lon1 + t * (lon2 - lon1) + random.uniform(-0.5, 0.5)
        
        vessels.append({
            "mmsi": f"4190{str(i).zfill(5)}",
            "name": VESSEL_NAMES[i % len(VESSEL_NAMES)],
            "vessel_type": random.choice(["VLCC", "Suezmax", "Aframax"]),
            "flag": random.choice(["IN", "PA", "LR", "MH", "BS"]),
            "latitude": round(lat, 4),
            "longitude": round(lon, 4),
            "heading": random.randint(0, 359),
            "speed_knots": round(random.uniform(8, 15), 1),
            "departure_port": random.choice(["Ras Tanura", "Kharg Island", "Basra", "Mina Al Ahmadi", "Ras Laffan"]),
            "destination_port": random.choice(["Paradip", "Mangalore", "Kochi", "Jamnagar", "Haldia", "Mumbai"]),
            "departure_country": random.choice(["Saudi Arabia", "Iraq", "UAE", "Kuwait", "Iran"]),
            "cargo_type": "Crude Oil",
            "cargo_kbd": round(random.uniform(500, 2000), 0),
            "status": random.choice(["underway", "underway", "underway", "anchored", "delayed"]),
            "corridor": corridor_code,
            "is_india_bound": True,
        })
    return vessels
