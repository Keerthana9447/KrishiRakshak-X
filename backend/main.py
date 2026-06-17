"""
KrishiRakshak X — FastAPI Backend
===================================
AI Farm War Room · Neural Network · Groq AI (openai/gpt-oss-20b)
Offline-first · Deploys on Render free tier
"""
import os, sys, logging
from pathlib import Path

ROOT = Path(__file__).parent
sys.path.insert(0, str(ROOT))

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-7s %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("krishirakshak")

# Auto-train neural network on startup if no model exists
def _ensure_model():
    from pathlib import Path
    model_file = ROOT / "ml" / "model" / "mlp_classifier.joblib"
    if not model_file.exists():
        log.info("Auto-training neural network (first run) …")
        from ml.neural_classifier import _load_or_train
        _load_or_train()
    else:
        log.info("Neural network model found at %s", model_file)

_ensure_model()

app = FastAPI(
    title="KrishiRakshak X API",
    version="1.0.0",
    description="AI Farm War Room — Neural Network + Groq AI (openai/gpt-oss-20b)",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all routes
from routes.detect    import router as r_detect
from routes.chat      import router as r_chat
from routes.farm      import router as r_farm
from routes.threats   import router as r_threats
from routes.weather   import router as r_weather
from routes.yield_    import router as r_yield
from routes.history   import router as r_history
from routes.dashboard import router as r_dashboard

for r in [r_detect, r_chat, r_farm, r_threats, r_weather, r_yield, r_history, r_dashboard]:
    app.include_router(r, prefix="/api")

(ROOT / "uploads").mkdir(exist_ok=True)
(ROOT / "ml" / "model").mkdir(parents=True, exist_ok=True)


@app.get("/")
async def root():
    return {
        "name":    "KrishiRakshak X",
        "status":  "operational",
        "ai":      "Neural Network (MLP 63→256→128→64→15) + Groq openai/gpt-oss-20b",
        "docs":    "/api/docs",
        "features": [
            "disease_detection", "farm_digital_twin", "threat_intelligence",
            "groq_ai_assistant", "yield_forecasting", "climate_simulation",
        ],
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    log.info("═"*55)
    log.info("  KrishiRakshak X — AI Farm War Room")
    log.info("  http://localhost:%d  |  /api/docs", port)
    log.info("  Groq model: openai/gpt-oss-20b")
    log.info("═"*55)
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
