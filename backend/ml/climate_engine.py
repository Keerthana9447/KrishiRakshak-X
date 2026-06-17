"""
KrishiRakshak X — Real Weather Engine
=======================================
Calls Open-Meteo API (100% free, no API key, global coverage) for real weather.
Uses Nominatim (OpenStreetMap) for real reverse geocoding.
Falls back to math-simulation ONLY if the network call fails.

Open-Meteo docs: https://open-meteo.com/en/docs
Nominatim docs:  https://nominatim.org/release-docs/develop/api/Reverse/
"""
from __future__ import annotations

import math
import hashlib
import logging
from datetime import datetime, timezone
from typing import Optional

log = logging.getLogger("krishirakshak.weather")


# ── WMO weather code → (description, icon) ───────────────────────────────────
def _wmo_condition(code: int) -> tuple[str, str]:
    if code == 0:                       return "Clear Sky",           "sun"
    if code in (1, 2):                  return "Partly Cloudy",       "cloud"
    if code == 3:                       return "Overcast",            "cloud"
    if code in (45, 48):               return "Foggy",               "cloud"
    if code in (51, 53, 55):           return "Drizzle",             "rain"
    if code in (61, 63, 65):           return "Rain",                "rain"
    if code in (66, 67):               return "Freezing Rain",       "rain"
    if code in (71, 73, 75, 77):       return "Snow",                "snow"
    if code in (80, 81, 82):           return "Rain Showers",        "rain"
    if code in (85, 86):               return "Snow Showers",        "snow"
    if code in (95,):                  return "Thunderstorm",        "storm"
    if code in (96, 99):               return "Thunderstorm w/ Hail","storm"
    return "Cloudy", "cloud"


def _farming_advice(temp: float, hum: float, wind: float, rain: float) -> dict:
    spray_ok  = temp < 35 and wind < 20 and hum < 85 and rain < 40
    irr_skip  = rain > 50
    harv_ok   = hum < 70 and rain < 30

    if hum > 80 and temp > 25:   risk = "VERY_HIGH"
    elif hum > 70 and temp > 20: risk = "HIGH"
    elif hum > 60:               risk = "MODERATE"
    else:                        risk = "LOW"

    risk_msg = {
        "VERY_HIGH": f"🔴 CRITICAL: Humidity {hum:.0f}% + {temp:.0f}°C — ideal pathogen conditions. Apply preventive fungicide NOW.",
        "HIGH":      f"🟠 HIGH: Humidity {hum:.0f}% elevated. Monitor crops daily. Consider preventive spray within 24 hours.",
        "MODERATE":  f"🟡 MODERATE: Humidity {hum:.0f}%. Inspect crops every 2–3 days.",
        "LOW":       f"🟢 LOW: Conditions unfavorable for most pathogens. Normal farming operations.",
    }

    return {
        "spray_window": {
            "ok": spray_ok,
            "reason": "✅ Good spray window: 6–9 AM, low wind, no rain forecast." if spray_ok else (
                "❌ Avoid spraying — " +
                ("rain expected soon. " if rain >= 40 else "") +
                ("wind too high (>20 km/h). " if wind >= 20 else "") +
                ("temperature too high." if temp >= 35 else "humidity too high.")
            ).strip(),
        },
        "irrigation": {
            "ok": not irr_skip,
            "reason": "⏸️ Skip irrigation — rain expected today. Save water." if irr_skip
                      else "💧 Proceed with normal irrigation. No rain forecast.",
        },
        "harvest": {
            "ok": harv_ok,
            "reason": "✅ Good harvest conditions — low humidity, no rain." if harv_ok
                      else "❌ Delay harvest — high humidity/rain will damage harvested crop.",
        },
        "disease_risk":   risk,
        "disease_reason": risk_msg[risk],
    }


# ── Real Open-Meteo API call ──────────────────────────────────────────────────
async def _fetch_open_meteo(lat: float, lon: float) -> dict:
    """
    Fetch REAL weather from Open-Meteo (free, no key, global).
    Returns full weather dict with hourly + 7-day forecast.
    """
    import httpx

    params = {
        "latitude":  lat,
        "longitude": lon,
        "current": [
            "temperature_2m", "relative_humidity_2m", "apparent_temperature",
            "weather_code", "wind_speed_10m", "surface_pressure",
            "precipitation_probability", "visibility", "dew_point_2m",
        ],
        "hourly": [
            "temperature_2m", "precipitation_probability", "weather_code",
        ],
        "daily": [
            "weather_code", "temperature_2m_max", "temperature_2m_min",
            "precipitation_probability_max",
        ],
        "wind_speed_unit": "kmh",
        "timezone":        "auto",
        "forecast_days":   7,
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get("https://api.open-meteo.com/v1/forecast", params=params)
        resp.raise_for_status()
        d = resp.json()

    cur = d["current"]
    temp       = round(float(cur["temperature_2m"]),          1)
    feels_like = round(float(cur["apparent_temperature"]),     1)
    humidity   = int(cur["relative_humidity_2m"])
    wind       = round(float(cur["wind_speed_10m"]),           1)
    pressure   = int(cur.get("surface_pressure", 1013))
    dew_point  = round(float(cur.get("dew_point_2m", temp-5)),1)
    rain_chance= int(cur.get("precipitation_probability") or 0)
    visibility = round(float(cur.get("visibility", 10000)) / 1000, 1)
    wmo_code   = int(cur.get("weather_code", 0))
    condition, _ = _wmo_condition(wmo_code)
    uv_index   = max(1, min(11, int(max(0, temp - 10) / 3))) if temp > 10 else 1

    # Hourly — 6 fixed time slots for today
    h_times = d["hourly"]["time"]
    h_temps = d["hourly"]["temperature_2m"]
    h_rain  = d["hourly"]["precipitation_probability"]
    h_codes = d["hourly"]["weather_code"]

    # Get today's date string from timezone-aware time
    today = d.get("current", {}).get("time", "")[:10]  # YYYY-MM-DD

    hourly = []
    for label, hr in [("6 AM",6),("9 AM",9),("12 PM",12),("3 PM",15),("6 PM",18),("9 PM",21)]:
        target = f"{today}T{hr:02d}:00"
        try:
            idx = h_times.index(target)
            _, icon = _wmo_condition(int(h_codes[idx] or 0))
            hourly.append({
                "time": label,
                "temp": int(round(h_temps[idx])),
                "rain": int(h_rain[idx] or 0),
                "icon": icon,
            })
        except (ValueError, IndexError):
            pass

    # 7-day daily forecast
    d_dates = d["daily"]["time"]
    d_codes = d["daily"]["weather_code"]
    d_max   = d["daily"]["temperature_2m_max"]
    d_min   = d["daily"]["temperature_2m_min"]
    d_rain  = d["daily"]["precipitation_probability_max"]

    DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
    weekly = []
    for i in range(min(7, len(d_dates))):
        _, icon = _wmo_condition(int(d_codes[i] or 0))
        try:
            dt    = datetime.strptime(d_dates[i], "%Y-%m-%d")
            label = "Today" if i == 0 else DAYS[dt.weekday()]
        except Exception:
            label = f"Day {i+1}"
        weekly.append({
            "day":  label,
            "high": int(round(d_max[i])),
            "low":  int(round(d_min[i])),
            "rain": int(d_rain[i] or 0),
            "icon": icon,
        })

    return {
        "temp":       temp,
        "feels_like": feels_like,
        "humidity":   humidity,
        "wind_speed": wind,
        "pressure":   pressure,
        "dew_point":  dew_point,
        "rain_chance":rain_chance,
        "visibility": visibility,
        "condition":  condition,
        "uv_index":   uv_index,
        "hourly":     hourly,
        "weekly":     weekly,
        "source":     "open-meteo",
    }


async def _reverse_geocode(lat: float, lon: float) -> str:
    """Get real city name from GPS coordinates using Nominatim (free, no key)."""
    import httpx
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "json"},
                headers={"User-Agent": "KrishiRakshak-X/1.0 (agriculture-app)"},
            )
            resp.raise_for_status()
            d    = resp.json()
            addr = d.get("address", {})
            city = (
                addr.get("city") or addr.get("town") or
                addr.get("village") or addr.get("county") or
                addr.get("state_district") or ""
            )
            state   = addr.get("state", "")
            country = addr.get("country", "")

            if city and state:
                return f"{city}, {state}"
            elif city and country:
                return f"{city}, {country}"
            elif city:
                return city
            elif state:
                return state
            return f"{lat:.3f}°N, {lon:.3f}°E"
    except Exception as e:
        log.debug("Reverse geocode failed: %s", e)
        return f"{lat:.3f}°N, {lon:.3f}°E"


def _get_season(month: int) -> str:
    if month in (12, 1, 2):   return "Winter"
    if month in (3, 4, 5):    return "Summer"
    if month in (6, 7, 8, 9): return "Monsoon"
    return "Post-Monsoon"


# ── Offline simulation fallback (used ONLY when API is unreachable) ───────────
def _simulate_weather(lat: float, lon: float) -> dict:
    """
    Math-based simulation. Used ONLY when Open-Meteo is unreachable.
    Clearly labelled as estimated in the response.
    """
    now   = datetime.now(timezone.utc)
    month = now.month

    SEASON_MOD = {
        1:(-5,-10,12), 2:(-3,-8,10), 3:(2,-5,10), 4:(6,-3,12),
        5:(8,0,20),    6:(3,15,65),  7:(1,20,80), 8:(0,18,75),
        9:(-1,10,55),  10:(-2,2,30), 11:(-4,-5,20),12:(-6,-8,15),
    }
    sm = SEASON_MOD[month]

    # Base temperature from latitude (rough estimate)
    base_temp = max(10, 35 - abs(lat - 15) * 0.6)
    ds = (int(hashlib.md5(f"{now.year}-{month}-{now.day}-{lat:.1f}-{lon:.1f}".encode()).hexdigest()[:8], 16) % 1000) / 1000.0

    temp     = round(base_temp + sm[0] + math.sin(ds * 6.28) * 3, 1)
    humidity = max(20, min(98, int(60 + sm[1] + math.cos(ds * 6.28) * 8)))
    rain     = max(0,  min(95, int(sm[2] + math.sin((ds + 0.3) * 6.28) * 15)))
    wind     = round(max(1, min(40, 8 + math.sin((ds + 0.5) * 6.28) * 6 + rain * 0.06)), 1)
    pressure = int(1013 - (temp - 25) * 0.5)
    dew_pt   = round(temp - ((100 - humidity) / 5), 1)
    uv       = max(1, min(11, int((temp - 10) / 3)))

    def cond(r):
        if r < 20: return "Clear Sky",     "sun"
        if r < 50: return "Partly Cloudy", "cloud"
        if r < 70: return "Light Rain",    "rain"
        return "Rain", "rain"

    condition, _ = cond(rain)

    hourly = []
    for label, hr in [("6 AM",6),("9 AM",9),("12 PM",12),("3 PM",15),("6 PM",18),("9 PM",21)]:
        ht  = int(round(temp + math.sin(math.pi * (hr-6) / 12) * 3))
        hr2 = max(0, min(95, int(rain + math.sin((ds + hr*0.05) * 6.28) * 12)))
        _, hicon = cond(hr2)
        hourly.append({"time": label, "temp": ht, "rain": hr2, "icon": hicon})

    DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
    weekly = []
    for i in range(7):
        wrain = max(0, min(95, int(sm[2] + math.sin((ds + i*0.15) * 6.28) * 18)))
        wmax  = int(round(temp + 3 + math.sin((ds + i*0.1) * 6.28) * 2))
        _, wicon = cond(wrain)
        label = "Today" if i == 0 else DAYS[(now.weekday() + i) % 7]
        weekly.append({"day": label, "high": wmax, "low": wmax - 6, "rain": wrain, "icon": wicon})

    return {
        "temp": temp, "feels_like": round(temp - 2, 1), "humidity": humidity,
        "wind_speed": wind, "pressure": pressure, "dew_point": dew_pt,
        "rain_chance": rain, "visibility": round(max(1, 15 - rain*0.1), 1),
        "condition": condition, "uv_index": uv,
        "hourly": hourly, "weekly": weekly,
        "source": "offline-estimate",
    }


async def generate_weather(
    lat:         float = 17.385,
    lon:         float = 78.4867,
    region_hint: Optional[str] = None,
) -> dict:
    """
    Main weather function.
    1. Reverse geocode coordinates → real city name
    2. Fetch real weather from Open-Meteo API
    3. Fall back to simulation ONLY if network fails
    """
    month  = datetime.now(timezone.utc).month
    season = _get_season(month)

    # Step 1: Real city name from GPS
    city = await _reverse_geocode(lat, lon)
    log.info("Location: %s (%.4f, %.4f)", city, lat, lon)

    # Step 2: Real weather from Open-Meteo
    weather_data = None
    try:
        weather_data = await _fetch_open_meteo(lat, lon)
        log.info("Open-Meteo: %s %.1f°C hum=%d%% rain=%d%%",
                 city, weather_data["temp"], weather_data["humidity"], weather_data["rain_chance"])
    except Exception as e:
        log.warning("Open-Meteo failed (%s) — using offline estimate", e)
        weather_data = _simulate_weather(lat, lon)

    fa = _farming_advice(
        weather_data["temp"],
        weather_data["humidity"],
        weather_data["wind_speed"],
        weather_data["rain_chance"],
    )

    return {
        "city":            city,
        "lat":             lat,
        "lon":             lon,
        "season":          season,
        **weather_data,
        "farming_advice":  fa,
    }
