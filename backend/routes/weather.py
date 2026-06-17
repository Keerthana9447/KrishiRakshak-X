"""Weather route — Real Open-Meteo API + Nominatim geocoding. No API key needed."""
import logging
from fastapi import APIRouter, Query
from typing import Optional
from ml.climate_engine import generate_weather

log    = logging.getLogger("krishirakshak.weather")
router = APIRouter()


@router.get("/weather")
async def weather(
    lat:    float = Query(...,  description="Latitude from browser GPS — REQUIRED"),
    lon:    float = Query(...,  description="Longitude from browser GPS — REQUIRED"),
    region: str   = Query("",  description="Optional region hint"),
):
    """
    Real weather for the given GPS coordinates.
    Uses Open-Meteo (free, no API key) + Nominatim reverse geocoding.
    Never returns hardcoded city data — always real weather for your location.
    """
    log.info("Weather request: lat=%.4f lon=%.4f", lat, lon)
    result = await generate_weather(lat=lat, lon=lon, region_hint=region or None)
    log.info("Weather: %s  %.1f°C  hum=%d%%  source=%s",
             result["city"], result["temp"], result["humidity"], result["source"])
    return result
