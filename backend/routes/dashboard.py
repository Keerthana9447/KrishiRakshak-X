"""Dashboard analytics route"""
import json
from pathlib import Path
from collections import Counter
from fastapi import APIRouter

router = APIRouter()
HISTORY = Path(__file__).parent.parent/"uploads"/"history.json"

@router.get("/dashboard")
async def dashboard():
    history = []
    try:
        if HISTORY.exists():
            history = json.loads(HISTORY.read_text())
    except Exception:
        pass

    leaves     = [h for h in history if h.get("is_leaf")]
    diseases   = [h["disease"]              for h in leaves]
    severities = [h.get("severity","none")  for h in leaves]
    crops      = [h.get("crop","Unknown")   for h in leaves]
    avg_conf   = round(sum(h.get("confidence",0) for h in leaves)/max(1,len(leaves)),1)
    healthy    = sum(1 for h in leaves if "Healthy" in h.get("disease",""))

    return {
        "total_scans":       len(history),
        "leaf_scans":        len(leaves),
        "healthy_count":     healthy,
        "diseased_count":    len(leaves)-healthy,
        "avg_confidence":    avg_conf,
        "top_diseases": [
            {"disease":d,"count":c,"pct":round(c/max(1,len(leaves))*100)}
            for d,c in Counter(diseases).most_common(6)
        ],
        "severity_breakdown": {
            "critical": Counter(severities)["critical"],
            "high":     Counter(severities)["high"],
            "medium":   Counter(severities)["medium"],
            "low":      Counter(severities)["low"],
            "none":     Counter(severities)["none"],
        },
        "top_crops":     [{"crop":c,"count":n} for c,n in Counter(crops).most_common(5)],
        "recent_scans":  history[:5],
    }
