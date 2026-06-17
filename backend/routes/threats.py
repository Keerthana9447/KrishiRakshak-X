"""Threat Intelligence route"""
from fastapi import APIRouter, Query
from ml.yield_predictor import generate_threat_assessment

router = APIRouter()

@router.get("/threats")
async def threats(
    farm_health: float = Query(75),
    humidity:    float = Query(65),
    temp:        float = Query(28),
):
    return generate_threat_assessment(farm_health, humidity, temp)
