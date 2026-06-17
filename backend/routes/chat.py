"""Chat route — Groq AI with model openai/gpt-oss-20b"""
import logging
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from ml.groq_ai import get_groq_response

log = logging.getLogger("kr.chat")
router = APIRouter()

class ChatReq(BaseModel):
    message:  str
    language: Optional[str] = None
    context:  Optional[dict] = None

@router.post("/chat")
async def chat(req: ChatReq):
    """Groq AI farming assistant — model: openai/gpt-oss-20b"""
    log.info("Chat: '%s' lang=%s", req.message[:60], req.language)
    result = get_groq_response(req.message, req.language, req.context)
    return result
