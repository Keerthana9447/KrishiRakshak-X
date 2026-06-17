"""
KrishiRakshak X — Groq AI Integration (Jarvis Mode)
=====================================================
Uses Groq API for ultra-fast LLM inference.
Model: configurable via GROQ_MODEL env var
Supports: English, Hindi, Telugu
"""
from __future__ import annotations
import os, logging
from typing import Optional
log = logging.getLogger("krishirakshak.groq")

GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")

SYSTEM_PROMPT = """You are KrishiRakshak X — the world's most advanced AI agriculture intelligence system.
You are the "Jarvis of Farming" — a futuristic AI brain that helps farmers with:
- Predictive disease outbreak analysis
- Smart irrigation and fertilizer recommendations  
- Pest control and IPM strategies
- Crop selection and yield optimization
- Climate-based farming advice
- Emergency agricultural decisions

You support English, Hindi (हिंदी), and Telugu (తెలుగు).
Detect the language from the user's message and respond in the same language.

Your responses must be:
- Highly specific and actionable
- Data-driven and scientific
- Formatted with clear sections using markdown
- Concise yet comprehensive (200-400 words max)
- Include specific quantities (dosages, timings, costs)

You represent a billion-dollar agriculture AI platform. Be confident, precise, and impactful.
Start responses with a relevant emoji and bold header.
Always end with a specific "AI Recommendation" tailored to the query."""

FALLBACK_RESPONSES = {
    "fertilizer": "🌱 **AI Fertilizer Intelligence**\n\nFor optimal crop nutrition, apply balanced NPK (120:60:80 kg/ha for tomato). Split nitrogen in 3 doses: basal (30%), 30-day (40%), 60-day (30%). Use potassium sulfate for better disease resistance. Add micronutrients: Zinc Sulfate 25 kg/ha, Boron 1 kg/ha.\n\n**AI Recommendation:** Apply calcium nitrate 1% foliar spray every 15 days to prevent blossom end rot and strengthen cell walls.",
    "disease": "🦠 **AI Disease Prediction Alert**\n\nBased on current climate pattern (humidity >80%, temp 22-28°C), fungal disease risk is HIGH. Most likely threats: Late Blight (Phytophthora infestans), Early Blight (Alternaria solani).\n\n**AI Recommendation:** Apply Mancozeb 75% WP (2g/L) preventively now. Inspect crops daily for early symptoms.",
    "irrigation": "💧 **Smart Irrigation Protocol**\n\nOptimal schedule: Drip irrigation 6-8 AM (minimize evaporation). Frequency varies by stage — seedling: daily light, vegetative: every 3 days, flowering: critical no-stress, fruiting: every 4 days.\n\n**AI Recommendation:** Install soil moisture sensors at 15cm depth. Trigger irrigation at 50% field capacity for maximum yield.",
    "default": "🌿 **KrishiRakshak X — AI Farm Intelligence**\n\nI can help you with: predictive disease detection, smart irrigation, precision fertilization, pest management, yield forecasting, and emergency crop decisions.\n\n**AI Recommendation:** Upload a leaf photo to our Disease Detection scanner for instant neural network diagnosis with treatment protocols.",
}


def get_groq_response(message: str, language: Optional[str] = None,
                      context: Optional[dict] = None) -> dict:
    """Call Groq API for AI response. Falls back to rule-based if API unavailable."""
    api_key = os.environ.get("GROQ_API_KEY","").strip()

    if not api_key:
        return _fallback_response(message, language)

    try:
        from groq import Groq
        client = Groq(api_key=api_key)

        # Build context-aware system message
        sys_msg = SYSTEM_PROMPT
        if context:
            sys_msg += f"\n\nCurrent farm context: {context}"

        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {"role": "system", "content": sys_msg},
                {"role": "user",   "content": message},
            ],
            max_tokens=512,
            temperature=0.7,
        )
        text    = response.choices[0].message.content
        tokens  = response.usage.total_tokens if response.usage else 0
        lang    = _detect_lang(message)
        return {
            "response":    text,
            "model":       GROQ_MODEL,
            "tokens":      tokens,
            "language":    language or lang,
            "suggestions": _suggestions(text),
            "source":      "groq",
        }
    except Exception as e:
        log.warning("Groq API error: %s — using fallback", e)
        return _fallback_response(message, language)


def _detect_lang(text: str) -> str:
    if any('\u0C00'<=c<='\u0C7F' for c in text): return "te"
    if any('\u0900'<=c<='\u097F' for c in text): return "hi"
    return "en"


def _fallback_response(message: str, language: Optional[str]) -> dict:
    """Rule-based fallback when Groq is unavailable."""
    from ml.chatbot import get_response
    result = get_response(message, language)
    return {**result, "source": "offline-fallback", "model": "offline-rule-engine"}


def _suggestions(text: str) -> list[str]:
    return [
        "Show me disease risk for my farm",
        "What fertilizer should I apply now?",
        "Predict next week's weather impact",
        "Generate emergency farm report",
    ]
