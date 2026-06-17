"""
KrishiRakshak X — AI Farm Digital Twin Engine
===============================================
Generates realistic live farm sector data for the
animated war room map. No external APIs.
"""
from __future__ import annotations
import math, hashlib, random
from datetime import datetime, timezone

SECTOR_NAMES = [
    "A1","A2","A3","A4",
    "B1","B2","B3","B4",
    "C1","C2","C3","C4",
    "D1","D2","D3","D4",
]

CROPS = ["Tomato","Rice","Corn","Potato","Wheat","Cotton","Chilli","Groundnut"]

THREATS = [
    {"id":"fungal_outbreak",  "name":"Fungal Outbreak",   "icon":"🍄","severity":"critical"},
    {"id":"heatwave_stress",  "name":"Heatwave Stress",   "icon":"🌡️","severity":"high"},
    {"id":"water_scarcity",   "name":"Water Scarcity",    "icon":"💧","severity":"high"},
    {"id":"pest_invasion",    "name":"Pest Invasion",     "icon":"🐛","severity":"medium"},
    {"id":"soil_degradation", "name":"Soil Degradation",  "icon":"🌱","severity":"medium"},
    {"id":"bacterial_blight", "name":"Bacterial Blight",  "icon":"🦠","severity":"high"},
    {"id":"late_blight_wave", "name":"Late Blight Wave",  "icon":"⚠️","severity":"critical"},
    {"id":"nitrogen_deficit", "name":"Nitrogen Deficit",  "icon":"🧪","severity":"low"},
]


def _seed(extra: str = "") -> float:
    """Deterministic daily seed for consistent same-day data."""
    now = datetime.now(timezone.utc)
    key = f"{now.year}-{now.month}-{now.day}-{extra}"
    h   = int(hashlib.md5(key.encode()).hexdigest()[:8], 16)
    return (h % 1000) / 1000.0


def _vary(base: float, spread: float, seed: float) -> float:
    """Add deterministic variation."""
    variation = math.sin(seed * 6.2832) * spread
    return max(0.0, min(100.0, base + variation))


def generate_farm_twin(num_sectors: int = 16) -> dict:
    """Generate complete farm digital twin state."""
    now   = datetime.now(timezone.utc)
    month = now.month

    # Season
    if month in (12,1,2):   season = "Winter"
    elif month in (3,4,5):  season = "Summer"
    elif month in (6,7,8,9):season = "Monsoon"
    else:                   season = "Post-Monsoon"

    # Base disease pressure per season
    base_pressure = {"Winter":25,"Summer":35,"Monsoon":70,"Post-Monsoon":50}[season]

    sectors = []
    for i, name in enumerate(SECTOR_NAMES[:num_sectors]):
        s = _seed(f"sector-{name}")
        s2= _seed(f"sec2-{name}")

        crop    = CROPS[i % len(CROPS)]
        health  = int(_vary(75 - base_pressure * 0.3, 20, s))
        moisture= int(_vary(55, 25, s2))
        temp    = round(_vary(28 + (3 if season=="Summer" else -2), 4, (s+0.3)%1.0), 1)
        disease_prob = max(0, min(99, int(_vary(base_pressure, 20, (s+0.5)%1.0))))

        # Status based on health
        if health >= 80:  status = "healthy"
        elif health >= 60:status = "warning"
        elif health >= 40:status = "infected"
        else:             status = "critical"

        # Active threat for some sectors
        threat = None
        if disease_prob > 60:
            t_idx = int(s * len(THREATS)) % len(THREATS)
            threat = THREATS[t_idx]["id"]

        sectors.append({
            "id":           name,
            "crop":         crop,
            "health":       health,
            "moisture":     moisture,
            "temperature":  temp,
            "disease_prob": disease_prob,
            "status":       status,
            "threat_id":    threat,
            "ndvi":         round(health / 100 * 0.85 + 0.05, 3),
            "nitrogen":     int(_vary(65, 20, (s+0.7)%1.0)),
            "area_ha":      round(2.5 + s * 3.0, 1),
        })

    # Overall farm score
    avg_health  = sum(s["health"] for s in sectors) / len(sectors)
    threat_count= sum(1 for s in sectors if s["status"] in ("infected","critical"))

    # Active threats
    active_threats = []
    seen = set()
    for s in sectors:
        if s["threat_id"] and s["threat_id"] not in seen and s["disease_prob"] > 55:
            seen.add(s["threat_id"])
            t = next(x for x in THREATS if x["id"] == s["threat_id"])
            active_threats.append({
                **t,
                "sector":      s["id"],
                "probability": s["disease_prob"],
                "message":     f"Sector {s['id']} — {s['crop']} at risk ({s['disease_prob']}%)",
            })

    # Sort by probability
    active_threats.sort(key=lambda x: x["probability"], reverse=True)

    return {
        "sectors":        sectors,
        "season":         season,
        "total_sectors":  num_sectors,
        "farm_health":    int(avg_health),
        "threat_count":   threat_count,
        "active_threats": active_threats[:4],
        "timestamp":      now.isoformat(),
        "ai_status":      "monitoring" if avg_health > 60 else "alert",
    }


def get_sector_detail(sector_id: str) -> dict:
    """Get detailed analysis for a single sector."""
    farm = generate_farm_twin()
    s    = next((x for x in farm["sectors"] if x["id"] == sector_id), None)
    if not s:
        return {"error": f"Sector {sector_id} not found"}

    seed = _seed(f"detail-{sector_id}")
    return {
        **s,
        "soil_ph":       round(_vary(6.5, 0.8, seed), 1),
        "organic_matter":round(_vary(2.2, 1.0, (seed+0.2)%1.0), 1),
        "phosphorus":    int(_vary(45, 20, (seed+0.4)%1.0)),
        "potassium":     int(_vary(120, 40, (seed+0.6)%1.0)),
        "recommendations": _get_recommendations(s),
    }


def _get_recommendations(sector: dict) -> list[str]:
    recs = []
    if sector["health"] < 50:
        recs.append(f"URGENT: Apply preventive fungicide to {sector['id']} immediately.")
    if sector["moisture"] < 35:
        recs.append(f"Increase irrigation in sector {sector['id']} — moisture critically low.")
    if sector["moisture"] > 80:
        recs.append(f"Reduce irrigation in {sector['id']} — waterlogging risk.")
    if sector["disease_prob"] > 65:
        recs.append(f"Scout {sector['id']} for early disease symptoms within 24 hours.")
    if sector["nitrogen"] < 40:
        recs.append(f"Apply nitrogen fertilizer to {sector['id']} — deficiency detected.")
    if not recs:
        recs.append(f"Sector {sector['id']} is stable. Monitor normally.")
    return recs
