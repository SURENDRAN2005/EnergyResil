"""
Quick verification script - run after installing requirements.
Tests that all imports work correctly.
"""
import sys

def check(name, fn):
    try:
        fn()
        print(f"  ✅ {name}")
        return True
    except Exception as e:
        print(f"  ❌ {name}: {e}")
        return False

print("\n🔍 Verifying EnergyResil Backend Dependencies\n")
print("=" * 50)

failures = 0

# Core
if not check("FastAPI", lambda: __import__("fastapi")): failures += 1
if not check("Uvicorn", lambda: __import__("uvicorn")): failures += 1
if not check("SQLAlchemy", lambda: __import__("sqlalchemy")): failures += 1
if not check("aiosqlite", lambda: __import__("aiosqlite")): failures += 1
if not check("Pydantic", lambda: __import__("pydantic")): failures += 1
if not check("Python-JOSE (JWT)", lambda: __import__("jose")): failures += 1
if not check("Passlib (bcrypt)", lambda: __import__("passlib")): failures += 1
if not check("APScheduler", lambda: __import__("apscheduler")): failures += 1

print()
# AI & ML
if not check("Google Generative AI (Gemini)", lambda: __import__("google.generativeai")): failures += 1
if not check("Scikit-learn", lambda: __import__("sklearn")): failures += 1
if not check("NumPy", lambda: __import__("numpy")): failures += 1
if not check("Pandas", lambda: __import__("pandas")): failures += 1
if not check("OR-Tools", lambda: __import__("ortools")): failures += 1
if not check("LangChain", lambda: __import__("langchain")): failures += 1

print()
# Network
if not check("HTTPX", lambda: __import__("httpx")): failures += 1
if not check("AIOHTTP", lambda: __import__("aiohttp")): failures += 1
if not check("Requests", lambda: __import__("requests")): failures += 1
if not check("WebSockets", lambda: __import__("websockets")): failures += 1

print()
# App modules
sys.path.insert(0, ".")
if not check("App Config", lambda: __import__("app.config")): failures += 1
if not check("App Database", lambda: __import__("app.database")): failures += 1
if not check("App Models", lambda: __import__("app.models")): failures += 1
if not check("Digital Twin Service", lambda: __import__("app.services.digital_twin")): failures += 1
if not check("Data Ingestion Service", lambda: __import__("app.services.data_ingestion")): failures += 1
if not check("Optimizer Service", lambda: __import__("app.services.optimizer")): failures += 1
if not check("AI Engine Service", lambda: __import__("app.services.ai_engine")): failures += 1

print()
print("=" * 50)
if failures == 0:
    print("🎉 All checks passed! Backend is ready to run.")
    print("\n   Run: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload")
else:
    print(f"⚠️  {failures} check(s) failed. Please review errors above.")
print()
