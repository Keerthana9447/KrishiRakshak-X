"""KrishiRakshak X — Yield Predictor & Threat Engine"""
from __future__ import annotations
import math, hashlib
from datetime import datetime, timezone

CROP_PROFILES = {
    "Tomato":     {"base_yield":25.0,"price":18,"season":"Rabi/Kharif","days":90,"water":600},
    "Rice":       {"base_yield":5.5, "price":20,"season":"Kharif",     "days":120,"water":1200},
    "Corn":       {"base_yield":7.0, "price":15,"season":"Kharif",     "days":100,"water":500},
    "Potato":     {"base_yield":22.0,"price":12,"season":"Rabi",       "days":90, "water":400},
    "Wheat":      {"base_yield":4.5, "price":22,"season":"Rabi",       "days":120,"water":450},
    "Cotton":     {"base_yield":2.0, "price":65,"season":"Kharif",     "days":180,"water":700},
    "Chilli":     {"base_yield":3.5, "price":80,"season":"Rabi/Kharif","days":150,"water":500},
    "Groundnut":  {"base_yield":2.5, "price":55,"season":"Kharif",     "days":110,"water":500},
    "Sugarcane":  {"base_yield":70.0,"price":3, "season":"Annual",     "days":365,"water":1500},
    "Soybean":    {"base_yield":2.2, "price":35,"season":"Kharif",     "days":100,"water":450},
}

def _dseed(x):
    return (int(hashlib.md5(str(x).encode()).hexdigest()[:8],16)%1000)/1000.0

def predict_yield(crop:str,area_ha:float=1.0,health_score:float=80.0,
                  disease_pressure:float=20.0)->dict:
    p = CROP_PROFILES.get(crop, CROP_PROFILES["Tomato"])
    s = _dseed(f"{crop}-{datetime.now().month}")

    # Yield modifiers
    health_mod   = health_score / 100
    disease_mod  = 1 - (disease_pressure / 100) * 0.6
    season_mod   = 0.95 + math.sin(s * 6.28) * 0.10
    climate_mod  = 0.90 + math.sin((s+0.3)*6.28) * 0.12

    yield_t_ha   = p["base_yield"] * health_mod * disease_mod * season_mod * climate_mod
    total_yield  = yield_t_ha * area_ha
    revenue      = total_yield * 1000 * p["price"]  # ₹ per quintal
    cost         = area_ha * (18000 + p["water"] * 2)
    profit       = revenue - cost
    risk_pct     = int(disease_pressure * 0.7 + (1-health_mod)*30)

    # 6-month forecast
    forecast = []
    for i in range(6):
        fm = max(0.3, 1 - i*0.05 + math.sin((s+i*0.1)*6.28)*0.08)
        forecast.append({
            "month": i+1,
            "yield": round(yield_t_ha * fm, 2),
            "revenue": int(total_yield * 1000 * p["price"] * fm),
        })

    return {
        "crop":        crop, "area_ha": area_ha,
        "yield_t_ha":  round(yield_t_ha,2),
        "total_yield": round(total_yield,2),
        "revenue":     int(revenue),
        "cost":        int(cost),
        "profit":      int(profit),
        "roi_pct":     int((profit/max(1,cost))*100),
        "risk_pct":    risk_pct,
        "days_to_harvest": p["days"],
        "market_price": p["price"],
        "forecast":    forecast,
        "recommendation": _yield_recommendation(profit,risk_pct,crop),
    }

def _yield_recommendation(profit,risk,crop):
    if risk>70: return f"⚠️ HIGH RISK: Consider crop insurance for {crop}. Apply disease prevention protocol immediately."
    if profit>50000: return f"✅ EXCELLENT outlook for {crop}. Maintain current inputs. Consider expanding area."
    if profit>0: return f"✅ PROFITABLE: {crop} yield looks positive. Optimize fertilizer timing for better margins."
    return f"❌ LOW RETURNS: Consider switching to higher-value crop or reducing input costs for {crop}."

THREAT_TEMPLATES = [
    {"id":"fungal_wave","name":"Fungal Disease Wave","severity":"critical","icon":"🍄",
     "desc":"High humidity + warm temps creating perfect fungal outbreak conditions","action":"Apply Mancozeb 75% WP 2g/L immediately. Spray all sectors preventively within 12 hours."},
    {"id":"heatwave","name":"Heatwave Crop Stress","severity":"high","icon":"🌡️",
     "desc":"Temperature exceeding 38°C causing heat stress and yield loss","action":"Increase irrigation frequency. Apply potassium sulfate 2g/L foliar. Create shade nets."},
    {"id":"water_crisis","name":"Irrigation Crisis","severity":"high","icon":"💧",
     "desc":"Soil moisture critically low across multiple sectors","action":"Activate emergency drip irrigation. Prioritize flowering crops. Apply anti-transpirant spray."},
    {"id":"pest_surge","name":"Pest Population Surge","severity":"medium","icon":"🐛",
     "desc":"Aphid and whitefly populations spiking across farm zones","action":"Deploy pheromone traps. Spray Imidacloprid 0.5ml/L. Release ladybird beetles."},
    {"id":"blast_risk","name":"Rice Blast Outbreak Risk","severity":"critical","icon":"⚡",
     "desc":"Climate conditions match blast outbreak signature from historical data","action":"Apply Tricyclazole 75% WP 0.6g/L at boot leaf stage. Drain and reflood fields."},
]

def generate_threat_assessment(farm_health:float=75,humidity:float=65,temp:float=28)->dict:
    threats = []
    s = _dseed(f"threats-{datetime.now().day}")

    for i,t in enumerate(THREAT_TEMPLATES):
        prob = _calculate_threat_prob(t["id"],farm_health,humidity,temp,s+i*0.2)
        if prob > 25:
            threats.append({**t,"probability":int(prob),"trend":"rising" if prob>55 else "stable"})

    threats.sort(key=lambda x:x["probability"],reverse=True)
    overall_risk = max((t["probability"] for t in threats),default=10)

    return {
        "threats": threats[:4],
        "overall_risk":   overall_risk,
        "risk_level":     "CRITICAL" if overall_risk>75 else "HIGH" if overall_risk>55 else "MODERATE" if overall_risk>35 else "LOW",
        "alerts_active":  len(threats),
        "ai_prediction":  f"AI predicts {len([t for t in threats if t['probability']>60])} high-probability threats in next 72 hours.",
    }

def _calculate_threat_prob(threat_id,health,humidity,temp,seed)->float:
    base = {
        "fungal_wave":  max(0,(humidity-60)*1.5 + (temp-20)*0.5 + (100-health)*0.3),
        "heatwave":     max(0,(temp-30)*3 + (100-humidity)*0.3 + (100-health)*0.2),
        "water_crisis": max(0,(50-humidity)*1.2 + (temp-28)*0.8 + (100-health)*0.2),
        "pest_surge":   max(0,40 + math.sin(seed*6.28)*15),
        "blast_risk":   max(0,(humidity-65)*1.2 + (temp-22)*0.8 + (100-health)*0.4),
    }.get(threat_id, 20)
    return min(95, max(5, base + math.sin(seed*3.14)*10))
