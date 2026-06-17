"""detect route"""
import json, logging
from pathlib import Path
from datetime import datetime, timezone
from fastapi import APIRouter, UploadFile, File, HTTPException
from ml.neural_classifier import predict

log = logging.getLogger("kr.detect")
router = APIRouter()
HISTORY = Path(__file__).parent.parent/"uploads"/"history.json"
MAX = 10*1024*1024

def _save(r, fname):
    try:
        h = json.loads(HISTORY.read_text()) if HISTORY.exists() else []
        h.insert(0,{"id":len(h)+1,"ts":datetime.now(timezone.utc).isoformat(),
                    "file":fname,"disease":r.get("disease"),"crop":r.get("crop",""),
                    "confidence":r.get("confidence",0),"severity":r.get("severity","none"),
                    "is_leaf":r.get("is_leaf",False)})
        HISTORY.parent.mkdir(exist_ok=True)
        HISTORY.write_text(json.dumps(h[:100],indent=2))
    except Exception as e:
        log.warning("history save: %s",e)

@router.post("/detect")
async def detect(image:UploadFile=File(None),file:UploadFile=File(None)):
    up = image or file
    if not up: raise HTTPException(422,"No image provided.")
    ct = (up.content_type or "image/jpeg").lower().split(";")[0].strip()
    data = await up.read()
    if len(data) > MAX: raise HTTPException(413,"Image too large. Max 10 MB.")
    if len(data) < 200: raise HTTPException(400,"Image appears empty.")
    try:
        r = predict(data, ct)
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    if r.get("is_leaf"): _save(r, up.filename or "upload")
    return r
