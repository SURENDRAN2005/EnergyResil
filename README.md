# 🛢️ EnergyResil — AI-Powered Energy Supply Chain Resilience System

> **India's Crude Oil Supply Chain Intelligence Platform**  
> Real-time AI monitoring, geopolitical risk analysis, Digital Twin visualization, and procurement optimization.

---

## 🏗 Architecture

```
Backend (FastAPI/Python) ←→ WebSocket ←→ Web App (React/Vite)
       ↕ SQLite DB              ↕ REST API
   AI Engine (Gemini)      Mobile-Responsive UI
   ML Risk Models (sklearn)
   Optimizer (OR-Tools)
   Data Ingestion (NewsAPI, EIA, OpenWeather)
```

## 📁 Project Structure

```
cruideOil/
├── backend/          # FastAPI Python backend
│   ├── app/
│   │   ├── main.py           # Entry point + WebSocket + scheduler
│   │   ├── config.py         # Settings from .env
│   │   ├── database.py       # SQLite async setup
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── services/
│   │   │   ├── ai_engine.py          # Gemini API + NLP analysis
│   │   │   ├── data_ingestion.py     # NewsAPI, Alpha Vantage, OpenWeather, AIS
│   │   │   ├── digital_twin.py       # Live state manager
│   │   │   ├── optimizer.py          # OR-Tools procurement optimizer
│   │   │   └── websocket_manager.py  # Live broadcast manager
│   │   └── routers/          # REST API endpoints
│   └── requirements.txt
└── web/              # React + Vite frontend
    └── src/
        ├── pages/            # Dashboard, Map, Scenario, Analytics, Alerts, Suppliers, Optimization
        ├── components/       # Map, Layout components
        ├── hooks/            # useWebSocket
        ├── store/            # Zustand state
        └── utils/            # API client, risk colors
```

## 🚀 Quick Start

### Prerequisites
- Python 3.10+ (`py --version`)
- Node.js 18+ (`node --version`)
- API Keys (optional but recommended): Gemini, NewsAPI, OpenWeather, Alpha Vantage

### 1. Add Your API Keys

Edit `backend/.env`:
```env
GEMINI_API_KEY=your_key_here        # https://aistudio.google.com/
NEWS_API_KEY=your_key_here          # https://newsapi.org/
OPENWEATHER_API_KEY=your_key_here   # https://openweathermap.org/api
ALPHA_VANTAGE_KEY=your_key_here     # https://www.alphavantage.co/
```

> **Without API keys**: The system runs with realistic simulated data — all features work!

### 2. Start the Backend

```bash
# Windows (double-click or run):
start_backend.bat

# Manual:
cd backend
py -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Backend runs at:** http://localhost:8000  
**API Docs (Swagger):** http://localhost:8000/docs

### 3. Start the Web App

```bash
# Windows (double-click or run):
start_web.bat

# Manual:
cd web
npm install
npm run dev
```

**Web App runs at:** http://localhost:5173

---

## 🔐 Default Login Credentials

| Role    | Username  | Password     | Access                        |
|---------|-----------|--------------|-------------------------------|
| Admin   | `admin`   | `Admin@123`  | Full access + scenario builder |
| Analyst | `analyst` | `Analyst@123`| Dashboard + scenarios         |
| Viewer  | `viewer`  | `Viewer@123` | Read-only dashboard           |

---

## 📊 Features

### 🗺 Digital Twin Map
- Dark-themed world map (CartoDB dark tiles)
- Color-coded shipping corridors (Green/Yellow/Orange/Red)
- Live vessel tracking with 🚢 markers
- Supplier country flag overlays
- Indian refinery locations
- Interactive popups with risk details

### 📡 Live Monitoring Dashboard
- Real-time supply chain health score (0-100)
- Brent/WTI/OPEC price ticker (live or simulated)
- Corridor risk matrix with progress bars
- AI-generated alert feed
- Refinery utilization table
- SPR (Strategic Petroleum Reserve) fill levels

### 🧪 Scenario Builder
- Corridor closure sliders (0-100%)
- Oil price delta parameters
- Demand increase simulation
- SPR release configuration
- AI-powered impact analysis
- Procurement optimization results

### 🏆 Procurement AI Engine
- Multi-criteria optimization (cost, stability, grade fit, distance, risk)
- 15 supplier country profiles
- Refinery crude grade compatibility matrix
- AI procurement recommendations via Gemini
- Radar chart score breakdowns

### 📈 Analytics
- 30-day oil price trend
- Risk vs dependency bar chart
- Alert severity distribution (pie chart)
- Fleet status distribution
- Key performance indicators

---

## 🔌 API Endpoints

| Method | Endpoint                    | Description                    |
|--------|-----------------------------|--------------------------------|
| POST   | `/api/auth/login`           | JWT authentication             |
| GET    | `/api/dashboard/snapshot`   | Full digital twin state        |
| GET    | `/api/corridors/`           | All shipping corridors         |
| GET    | `/api/suppliers/`           | All supplier profiles          |
| POST   | `/api/scenarios/simulate`   | Run scenario simulation        |
| GET    | `/api/alerts/`              | List geopolitical alerts       |
| GET    | `/api/prices/`              | Oil price data                 |
| GET    | `/api/optimization/recommend`| Procurement recommendations   |
| WS     | `/ws/live`                  | Real-time WebSocket updates    |

---

## 🧠 AI & ML Components

### Gemini 1.5 Flash (Google)
- News article geopolitical event extraction
- Event classification: war, sanctions, piracy, weather, accidents
- Procurement recommendation generation
- Corridor-specific impact analysis

### Scikit-learn (Rule-based fallback)
- Keyword-based news analysis when Gemini unavailable
- Corridor risk scoring from weighted factors
- Feature: news sentiment + weather + base geopolitical stability

### OR-Tools / Weighted Optimizer
- Multi-criteria supplier selection
- Constraints: refinery grade compatibility, delivery time, cost, geopolitical risk
- 45% max allocation per single supplier (diversification rule)

---

## 🌍 Monitored Corridors

| Code | Corridor              | India Dependency | Throughput (Mbd) |
|------|-----------------------|-----------------|------------------|
| SH   | Strait of Hormuz      | 57%             | 21.0             |
| BAB  | Bab-el-Mandeb         | 15%             | 8.8              |
| RS   | Red Sea               | 14%             | 7.5              |
| SC   | Suez Canal            | 8%              | 9.5              |
| CGH  | Cape of Good Hope     | 6%              | 5.8              |
| MED  | Mediterranean Sea     | 4%              | 3.5              |
| WAFR | West Africa Route     | 5%              | 2.5              |
| BRS  | Black Sea / Bosphorus | 6%              | 3.0              |

---

## 📱 Mobile Responsive
The web app is fully mobile-responsive with:
- Collapsible sidebar with overlay
- Responsive grid layouts
- Touch-friendly sliders in Scenario Builder
- Adapted typography for small screens

---

## 🔄 Data Refresh Schedule
| Source        | Interval | Fallback |
|---------------|----------|----------|
| News / AI     | 10 min   | Simulated geopolitical events |
| Oil Prices    | 5 min    | Market-realistic simulation   |
| Weather       | 30 min   | Regional wind/storm simulation |
| AIS Vessels   | 5 min    | Route-based position simulation |

---

## 🛠 Tech Stack

| Component      | Technology              |
|---------------|-------------------------|
| Backend       | FastAPI (Python 3.12)   |
| Database      | SQLite + SQLAlchemy 2.0 |
| AI/NLP        | Google Gemini 1.5 Flash |
| ML            | Scikit-learn            |
| Optimization  | OR-Tools CP-SAT         |
| Scheduler     | APScheduler             |
| Frontend      | React 18 + Vite 5       |
| Map           | Leaflet.js + React-Leaflet |
| Charts        | Recharts               |
| State         | Zustand                 |
| Auth          | JWT (python-jose)       |
| Real-time     | FastAPI WebSockets      |
