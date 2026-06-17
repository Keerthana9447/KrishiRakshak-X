"""KrishiRakshak X — Offline chatbot fallback (used when Groq is unavailable)."""
from __future__ import annotations
import re, random
from typing import Optional

RESPONSES = {
    "fertilizer":{"en":["🌱 **AI Fertilizer Intelligence**\n\n**NPK by Crop (kg/ha):**\n- Tomato: N 120–150 | P 60–80 | K 80–100\n- Rice: N 100–120 | P 40–60 | K 40–60\n- Wheat: N 120–150 | P 60 | K 40\n- Corn: N 150–200 | P 60–75 | K 75\n\n**Apply in splits:** Nitrogen in 3 doses. P and K as base.\n**Organic:** FYM 10–15 t/ha before planting.\n\n**AI Recommendation:** Add micronutrients — Zinc Sulfate 25 kg/ha prevents stunted growth."]},
    "disease":{"en":["🦠 **AI Disease Threat Analysis**\n\nEarly warning signs to watch:\n- 🟤 Brown lesions → Fungal blight\n- ⚪ White powder → Powdery mildew\n- 🔴 Orange pustules → Rust\n- ⚫ Dark water-soaked spots → Late blight (CRITICAL)\n\n**Protocol:** Remove infected leaves → Stop overhead irrigation → Apply copper fungicide.\n\n**AI Recommendation:** Upload leaf photo to Disease Scanner for instant neural network diagnosis."]},
    "irrigation":{"en":["💧 **Smart Irrigation AI**\n\nOptimal timing: 6–8 AM (minimize evaporation). Use drip irrigation — 40% water saving.\n\n**By crop stage:**\n- Seedling: light, daily\n- Vegetative: every 3–4 days\n- Flowering: never stress\n- Fruiting: every 4–5 days\n\n**AI Recommendation:** Install tensiometers at 15cm depth. Irrigate at 50% field capacity."]},
    "pest":{"en":["🐛 **AI Pest Intelligence**\n\nTop threats:\n- Whitefly: yellow sticky traps + Imidacloprid 0.5ml/L\n- Aphids: strong water jet + Dimethoate 1.5ml/L\n- Caterpillars: Bt 2g/L + pheromone traps\n- Thrips: blue traps + Spinosad 0.5ml/L\n\n**AI Recommendation:** Scout 5% of field weekly at dawn for early detection."]},
    "weather":{"en":["🌦️ **Climate Intelligence Report**\n\nDisease risk by conditions:\n- Humidity >80% + Temp 20–28°C = CRITICAL risk\n- Humidity 60–80% = HIGH risk\n- Humidity <60% = LOW risk\n\nSpray window: 6–9 AM, wind <15 km/h, no rain forecast.\n\n**AI Recommendation:** Check Weather Intelligence page for daily farming recommendations."]},
    "yield":{"en":["📈 **AI Yield Forecaster**\n\nYield depends on: variety selection (30%), water management (25%), nutrition (25%), disease control (20%).\n\nHigh-value crops for AP/Telangana: Chilli (₹80/kg), Tomato (₹18/kg), Groundnut (₹55/kg).\n\n**AI Recommendation:** Crop rotation — Cereal→Legume→Vegetable increases soil health and yield 15%."]},
    "help":{"en":["🤖 **KrishiRakshak X — AI Capabilities**\n\n1. 🌿 Fertilizer → NPK, organic, schedules\n2. 💧 Irrigation → Drip, timing, water saving\n3. 🐛 Pest Control → IPM, organic, chemical\n4. 🦠 Disease → Identification, treatment\n5. 🌾 Crop Selection → Seasonal, regional\n6. 🌦️ Weather → Disease risk, spray timing\n7. 📈 Yield → Forecasting, profit analysis\n\nAsk in English, Hindi (हिंदी), or Telugu (తెలుగు)!"]},
    "greeting":{"en":["🌿 **Namaste! I'm KrishiRakshak X AI.**\n\nYour futuristic farming intelligence system. I can predict crop disasters, optimize yields, and guide precision farming.\n\nAsk me anything about your farm — in English, Hindi, or Telugu!"]},
    "default":{"en":["🌾 **KrishiRakshak X is ready.**\n\nAsk about: fertilizers, irrigation, pests, diseases, crops, weather, or yield forecasting.\n\nOr use voice commands: 'Show critical sectors', 'Predict disease risk', 'Optimize irrigation'."]}
}

PATTERNS = {
    "fertilizer": [r"\bfertil",r"\bnpk\b",r"\burea\b",r"\bnitrogen\b",r"\bphosphorus\b",r"\bpotassium\b",r"\bcompost\b",r"\bmanure\b",r"\bkhad"],
    "disease":    [r"\bdisease\b",r"\bblight\b",r"\brust\b",r"\bmildew\b",r"\bspot\b",r"\binfect",r"\bfungal\b",r"\bbacter",r"\brog\b",r"\btegulu"],
    "irrigation": [r"\birrigat",r"\bwater\b",r"\bdrip\b",r"\bsinch",r"\bneeru"],
    "pest":       [r"\bpest\b",r"\binsect\b",r"\baphid\b",r"\bwhitefly\b",r"\bworm\b",r"\bpurugu"],
    "weather":    [r"\bweather\b",r"\brain\b",r"\bclimate\b",r"\bhumidity\b",r"\bmausam\b",r"\bvanam"],
    "yield":      [r"\byield\b",r"\bharvest\b",r"\bprofit\b",r"\bcrop.*product",r"\bproduc"],
    "help":       [r"\bhelp\b",r"\bwhat can\b",r"\bfeature"],
    "greeting":   [r"\bhello\b",r"\bhi\b",r"\bnamaste\b",r"\bhey\b"],
}

def _detect_lang(t):
    if any('\u0C00'<=c<='\u0C7F' for c in t): return "te"
    if any('\u0900'<=c<='\u097F' for c in t): return "hi"
    return "en"

def _detect_intent(t):
    tl=t.lower()
    for intent,pats in PATTERNS.items():
        if any(re.search(p,tl) for p in pats): return intent
    return "default"

def get_response(message:str, language:Optional[str]=None)->dict:
    lang   = language if language in ("en","hi","te") else _detect_lang(message)
    intent = _detect_intent(message)
    bank   = RESPONSES.get(intent,RESPONSES["default"])
    texts  = bank.get(lang, bank.get("en",["I can help with farming questions!"]))
    return {
        "response":    random.choice(texts),
        "intent":      intent,
        "language":    lang,
        "suggestions": ["Fertilizer advice","Pest control","Disease prediction","Yield forecast"],
    }
