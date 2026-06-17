"""Yield Prediction route"""
from fastapi import APIRouter, Query
from ml.yield_predictor import predict_yield, CROP_PROFILES

router = APIRouter()

@router.get("/yield")
async def yield_forecast(
    crop:             str   = Query("Tomato"),
    area_ha:          float = Query(1.0),
    health_score:     float = Query(80.0),
    disease_pressure: float = Query(20.0),
):
    return predict_yield(crop, area_ha, health_score, disease_pressure)

@router.get("/crops")
async def list_crops():
    return {"crops": list(CROP_PROFILES.keys())}
