"""Farm Digital Twin route"""
from fastapi import APIRouter
from ml.farm_twin import generate_farm_twin, get_sector_detail

router = APIRouter()

@router.get("/farm")
async def farm_state(): return generate_farm_twin()

@router.get("/farm/{sector_id}")
async def sector_detail(sector_id: str): return get_sector_detail(sector_id.upper())
