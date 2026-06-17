# 🌱 KrishiRakshak X — AI Farm War Room

> *"The Operating System for Future Agriculture"*

A world-class AI agriculture platform with:
- 🧠 **Neural Network** (MLP 63→256→128→64→15) trained on PlantVillage
- ⚡ **Groq AI** (`openai/gpt-oss-20b`) — ultra-fast LLM for Jarvis assistant
- 🌍 **Farm Digital Twin** — animated 16-sector live farm map
- 🛰️ **Satellite NDVI Vision** — multi-spectral canvas rendering
- 🚨 **AI Threat Intelligence** — predictive disease outbreak detection
- 🌦️ **Offline Climate Engine** — no API key needed
- 📈 **Yield Forecaster** — ML-based profit prediction
- 🎙️ **Voice Commands** — browser speech recognition (EN/HI/TE)

---

## 🚀 Run Locally

### Backend (Terminal 1)

```bash
cd backend

# Create & activate virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Add your Groq API key
cp .env.example .env
# Edit .env → set GROQ_API_KEY=your_key_here

# Load env and start (neural network auto-trains on first run ~20 sec)
export $(cat .env | xargs)        # Windows: set GROQ_API_KEY=your_key
python main.py
```

Backend → **http://localhost:8000**
Docs    → **http://localhost:8000/api/docs**

### Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Frontend → **http://localhost:5173**

---

## 🌐 Deploy to Production

### Backend → Render (Free tier)

1. Push `backend/` to GitHub
2. [render.com](https://render.com) → New Web Service → Connect repo
3. Settings:
   - **Build:** `pip install -r requirements.txt`
   - **Start:** `python main.py`
   - **Environment:** Python 3.11
4. Add environment variable: `GROQ_API_KEY` = your key
5. Deploy ✅

### Frontend → Vercel (Free tier)

1. Push `frontend/` to GitHub
2. [vercel.com](https://vercel.com) → New Project → Import repo
3. Add env var: `VITE_API_URL` = `https://your-render-url.onrender.com`
4. Deploy ✅

---

## 🧠 Train on Real Kaggle Dataset

### Download PlantVillage dataset

```bash
pip install kaggle
# Setup: https://www.kaggle.com/account → Create API Token → download kaggle.json
mkdir ~/.kaggle && cp kaggle.json ~/.kaggle/ && chmod 600 ~/.kaggle/kaggle.json

# Download (87,000 images, 38 classes)
kaggle datasets download -d abdallahalidev/plantvillage-dataset
unzip plantvillage-dataset.zip -d datasets/

# Also download rice diseases
kaggle datasets download -d minhhuy2810/rice-diseases-image-dataset
unzip rice-diseases-image-dataset.zip -d datasets/RiceDisease/
```

### Train the neural network

```bash
cd backend
python train/train_kaggle.py --data_dir datasets/PlantVillage --epochs 300

# Options:
# --max_per_class 800  (images per class, reduce for speed)
# --hidden_layers 256,128,64  (MLP architecture)
# Model saved to: ml/model/mlp_classifier.joblib
```

Restart backend to use the Kaggle-trained model automatically.

---

## 📁 Project Structure

```
KrishiRakshak-X/
├── backend/
│   ├── main.py                     # FastAPI app
│   ├── requirements.txt            # 9 packages (no torch/tf)
│   ├── runtime.txt                 # Python 3.11.9
│   ├── render.yaml                 # Render deployment
│   ├── .env.example
│   ├── ml/
│   │   ├── neural_classifier.py    # MLP 63→256→128→64→15
│   │   ├── feature_extractor.py    # 63-dim image features
│   │   ├── groq_ai.py             # Groq openai/gpt-oss-20b
│   │   ├── farm_twin.py           # Digital twin data
│   │   ├── climate_engine.py      # Offline weather
│   │   ├── yield_predictor.py     # Yield + threat engine
│   │   └── chatbot.py             # Offline NLP fallback
│   ├── routes/                     # FastAPI endpoints
│   │   ├── detect.py              # POST /api/detect
│   │   ├── chat.py                # POST /api/chat (Groq)
│   │   ├── farm.py                # GET  /api/farm
│   │   ├── threats.py             # GET  /api/threats
│   │   ├── weather.py             # GET  /api/weather
│   │   ├── yield_.py              # GET  /api/yield
│   │   ├── history.py             # GET  /api/history
│   │   └── dashboard.py           # GET  /api/dashboard
│   └── train/
│       └── train_kaggle.py        # PlantVillage training
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── WarRoom.jsx         # 🎯 Main Farm War Room
    │   │   ├── Detect.jsx          # Neural network scanner
    │   │   ├── Threats.jsx         # AI threat intelligence
    │   │   ├── Satellite.jsx       # NDVI canvas vision
    │   │   ├── Climate.jsx         # Weather intelligence
    │   │   ├── Yield.jsx           # Yield forecaster
    │   │   ├── Assistant.jsx       # Jarvis voice AI
    │   │   └── History.jsx         # Scan archive
    │   └── components/
    │       ├── ui/FarmMap.jsx      # Animated SVG farm grid
    │       └── ui/AICore.jsx       # Canvas AI brain sphere
    ├── vercel.json                 # Vercel SPA config
    └── vite.config.js             # Dev proxy + build
```

---

## 🔑 Environment Variables

### Backend `.env`
```
GROQ_API_KEY=gsk_...              # Required for Jarvis AI
GROQ_MODEL=openai/gpt-oss-20b    # Groq model
PORT=8000
```

### Frontend `.env`
```
VITE_API_URL=                    # Empty = localhost (dev)
# VITE_API_URL=https://your-api.onrender.com  (production)
```

---

## ✅ API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| POST | `/api/detect` | Neural network disease detection |
| POST | `/api/chat` | Groq AI farming assistant |
| GET  | `/api/farm` | Farm digital twin (16 sectors) |
| GET  | `/api/threats` | AI threat assessment |
| GET  | `/api/weather` | Offline climate data |
| GET  | `/api/yield` | Yield & profit forecast |
| GET  | `/api/history` | Scan history |
| GET  | `/api/dashboard` | Analytics |
| GET  | `/api/docs` | Swagger UI |

---

## 🎙️ Jarvis Voice Commands

Open Assistant page → click 🎤 → speak:
- *"Show critical sectors"*
- *"Predict disease risk for my tomato farm"*
- *"What fertilizer for rice in monsoon?"*
- *"Generate emergency farm report"*
- *"Optimize irrigation for drought conditions"*

Works in English, Hindi (हिंदी), Telugu (తెలుగు).

---

## 🏆 Why This Wins

| Feature | Other Teams | KrishiRakshak X |
|---------|------------|-----------------|
| AI Model | API call | Real MLP neural network |
| Disease Detection | Hash/mock | 63-feature extraction → MLP |
| Farm View | Static images | Live animated SVG digital twin |
| Weather | OpenWeather API | Smart offline engine |
| Assistant | Simple chatbot | Groq AI (openai/gpt-oss-20b) + voice |
| Satellite | None | Multi-spectral canvas rendering |
| Threat AI | None | Predictive outbreak probability |
| Languages | English only | EN + Hindi + Telugu |
| Deployment | Fails | Vercel + Render, zero config |
