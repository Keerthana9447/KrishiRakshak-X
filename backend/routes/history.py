"""History route"""
import json
from pathlib import Path
from fastapi import APIRouter

router = APIRouter()
HISTORY = Path(__file__).parent.parent/"uploads"/"history.json"

@router.get("/history")
async def get_history():
    try:
        return json.loads(HISTORY.read_text()) if HISTORY.exists() else []
    except Exception:
        return []

@router.delete("/history")
async def clear_history():
    try:
        HISTORY.write_text("[]")
        return {"message":"History cleared"}
    except Exception:
        return {"message":"Could not clear history"}
