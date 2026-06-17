"""
KrishiRakshak X — MLP Neural Network Disease Classifier
=========================================================
Architecture: 63 → 256 → 128 → 64 → 15 classes
Framework:    scikit-learn MLPClassifier (real neural network)
Training:     Synthetic leaf feature data (instant) OR real Kaggle PlantVillage

Disease classes (15):
  0  Healthy
  1  Tomato Late Blight
  2  Tomato Early Blight
  3  Tomato Bacterial Spot
  4  Tomato Leaf Mold
  5  Tomato Yellow Leaf Curl Virus
  6  Potato Late Blight
  7  Potato Early Blight
  8  Corn Common Rust
  9  Corn Northern Leaf Blight
  10 Rice Blast
  11 Powdery Mildew
  12 Leaf Rust
  13 Bacterial Blight
  14 Fungal Leaf Spot
"""
from __future__ import annotations

import io
import json
import logging
import pathlib
import numpy as np

log = logging.getLogger("krishirakshak.nn")

MODEL_DIR   = pathlib.Path(__file__).parent / "model"
MODEL_FILE  = MODEL_DIR / "mlp_classifier.joblib"
SCALER_FILE = MODEL_DIR / "scaler.joblib"

CLASSES = [
    "Healthy",
    "Tomato Late Blight",
    "Tomato Early Blight",
    "Tomato Bacterial Spot",
    "Tomato Leaf Mold",
    "Tomato Yellow Leaf Curl Virus",
    "Potato Late Blight",
    "Potato Early Blight",
    "Corn Common Rust",
    "Corn Northern Leaf Blight",
    "Rice Blast",
    "Powdery Mildew",
    "Leaf Rust",
    "Bacterial Blight",
    "Fungal Leaf Spot",
]

# Full disease metadata
DISEASE_META = {
    "Healthy": {
        "label": "Healthy Crop", "label_te": "ఆరోగ్యకరమైన పంట", "label_hi": "स्वस्थ फसल",
        "severity": "none", "severity_pct": 0, "spread_risk": 0, "color": "#22c55e",
        "pathogen": "None", "recovery_days": "N/A", "affected_area_pct": 0,
        "organic": [], "chemical": [],
        "prevention": ["Continue current care routine.", "Monitor weekly.", "Maintain proper spacing."],
        "fertilizer": "Continue standard NPK schedule.",
        "irrigation": "Maintain regular schedule. Check soil moisture every 2–3 days.",
        "description": "No disease symptoms detected. Crop appears healthy.",
        "ai_risk": "LOW",
    },
    "Tomato Late Blight": {
        "label": "Tomato Late Blight", "label_te": "టొమాటో ఆలస్య ఎండు తెగులు", "label_hi": "टमाटर लेट ब्लाइट",
        "severity": "high", "severity_pct": 74, "spread_risk": 82, "color": "#f97316",
        "pathogen": "Phytophthora infestans", "recovery_days": "14–21", "affected_area_pct": 35,
        "organic": ["Remove infected leaves immediately.", "Copper Hydroxide spray 2 g/L every 7 days.", "Switch to drip irrigation.", "Prune for airflow."],
        "chemical": ["Mancozeb 75% WP — 2 g/L every 7–10 days.", "Metalaxyl 8% + Mancozeb 64% WP — 2.5 g/L.", "Cymoxanil 8% + Mancozeb 64% WP for severe cases."],
        "prevention": ["Disease-resistant varieties.", "60 cm plant spacing.", "Mulch to prevent soil splash."],
        "fertilizer": "Reduce nitrogen. Potassium 60 kg/ha. Calcium Nitrate strengthens cells.",
        "irrigation": "Drip only. Never water evenings. Soil at 60–70% capacity.",
        "description": "Dark water-soaked lesions with white mold. Spreads rapidly in cool wet conditions.",
        "ai_risk": "VERY HIGH",
    },
    "Tomato Early Blight": {
        "label": "Tomato Early Blight", "label_te": "టొమాటో ముందస్తు ఎండు తెగులు", "label_hi": "टमाटर अर्ली ब्लाइट",
        "severity": "medium", "severity_pct": 52, "spread_risk": 55, "color": "#f59e0b",
        "pathogen": "Alternaria solani", "recovery_days": "10–14", "affected_area_pct": 20,
        "organic": ["Remove infected lower leaves.", "Neem oil 5 ml/L weekly.", "Mulch to prevent soil splash."],
        "chemical": ["Chlorothalonil 75% WP — 2 g/L every 7–10 days.", "Iprodione 50% WP — 1.5 g/L."],
        "prevention": ["Rotate crops 2 years.", "Certified disease-free seeds."],
        "fertilizer": "NPK 19:19:19 at 2 g/L foliar. Avoid excess nitrogen.",
        "irrigation": "Water early morning. Allow foliage to dry before evening.",
        "description": "Concentric brown rings (target-board) on older leaves from the bottom.",
        "ai_risk": "MODERATE",
    },
    "Tomato Bacterial Spot": {
        "label": "Tomato Bacterial Spot", "label_te": "టొమాటో బ్యాక్టీరియల్ స్పాట్", "label_hi": "टमाटर बैक्टीरियल स्पॉट",
        "severity": "medium", "severity_pct": 58, "spread_risk": 65, "color": "#f59e0b",
        "pathogen": "Xanthomonas vesicatoria", "recovery_days": "14–21", "affected_area_pct": 28,
        "organic": ["Copper bactericide every 7–10 days.", "Remove infected leaves.", "Avoid wet field work."],
        "chemical": ["Copper oxychloride 50% WP — 3 g/L.", "Streptomycin 90% SP — 0.5 g/L."],
        "prevention": ["Certified pathogen-free seeds.", "Crop rotation 2+ years.", "Sanitize tools."],
        "fertilizer": "Balanced NPK. Avoid excess nitrogen.",
        "irrigation": "Drip only. Keep foliage dry.",
        "description": "Small dark water-soaked spots turning brown with yellow halos.",
        "ai_risk": "HIGH",
    },
    "Tomato Leaf Mold": {
        "label": "Tomato Leaf Mold", "label_te": "టొమాటో ఆకు అచ్చు", "label_hi": "टमाटर लीफ मोल्ड",
        "severity": "medium", "severity_pct": 50, "spread_risk": 45, "color": "#f59e0b",
        "pathogen": "Passalora fulva", "recovery_days": "10–14", "affected_area_pct": 22,
        "organic": ["Improve ventilation immediately.", "Copper spray.", "Remove infected leaves."],
        "chemical": ["Chlorothalonil 75% WP — 2 g/L.", "Mancozeb 75% WP — 2 g/L."],
        "prevention": ["Reduce humidity below 85%.", "Space plants for airflow.", "Resistant varieties."],
        "fertilizer": "Normal NPK. Avoid excess nitrogen.",
        "irrigation": "Avoid wetting foliage.",
        "description": "Pale yellow patches on upper leaf. Olive-gray mold on underside.",
        "ai_risk": "MODERATE",
    },
    "Tomato Yellow Leaf Curl Virus": {
        "label": "Tomato Yellow Leaf Curl Virus", "label_te": "టొమాటో పసుపు ఆకు కర్ల్ వైరస్", "label_hi": "टमाटर येलो लीफ कर्ल वायरस",
        "severity": "high", "severity_pct": 78, "spread_risk": 80, "color": "#f97316",
        "pathogen": "TYLCV (Begomovirus)", "recovery_days": "No cure — manage spread", "affected_area_pct": 45,
        "organic": ["Destroy infected plants immediately.", "Yellow sticky traps.", "Neem oil 5 ml/L."],
        "chemical": ["Imidacloprid 17.8% SL — 0.5 ml/L.", "Thiamethoxam 25% WG — 0.3 g/L."],
        "prevention": ["TYLCV-resistant varieties.", "Reflective mulch.", "Field sanitation."],
        "fertilizer": "Balanced NPK. Potassium 60 kg/ha.",
        "irrigation": "Normal drip. Avoid plant stress.",
        "description": "Yellowing + upward curling of young leaves. Stunted growth. Whitefly-transmitted.",
        "ai_risk": "VERY HIGH",
    },
    "Potato Late Blight": {
        "label": "Potato Late Blight", "label_te": "బంగాళాదుంప ఆలస్య ఎండు తెగులు", "label_hi": "आलू लेट ब्लाइट",
        "severity": "critical", "severity_pct": 92, "spread_risk": 95, "color": "#ef4444",
        "pathogen": "Phytophthora infestans", "recovery_days": "IMMEDIATE ACTION", "affected_area_pct": 60,
        "organic": ["Remove ALL infected plants NOW.", "Copper fungicide immediately.", "Isolate affected zone."],
        "chemical": ["Metalaxyl 35% WS — seed + foliar.", "Propamocarb 722 SL — 2.5 ml/L every 5–7 days."],
        "prevention": ["Certified seed potatoes.", "Kufri Jyoti / Kufri Bahar resistant varieties."],
        "fertilizer": "STOP nitrogen. Increase potassium immediately.",
        "irrigation": "STOP all irrigation. Dry the field.",
        "description": "CRITICAL: Can destroy entire crop in 7–10 days. Immediate action required.",
        "ai_risk": "CRITICAL",
    },
    "Potato Early Blight": {
        "label": "Potato Early Blight", "label_te": "బంగాళాదుంప ముందస్తు తెగులు", "label_hi": "आलू अर्ली ब्लाइट",
        "severity": "medium", "severity_pct": 48, "spread_risk": 45, "color": "#f59e0b",
        "pathogen": "Alternaria solani", "recovery_days": "10–14", "affected_area_pct": 22,
        "organic": ["Remove infected leaves.", "Neem spray weekly."],
        "chemical": ["Mancozeb 75% WP — 2 g/L.", "Chlorothalonil 75% WP — 2 g/L."],
        "prevention": ["Crop rotation.", "Destroy crop residue."],
        "fertilizer": "Balanced NPK.", "irrigation": "Water early morning.",
        "description": "Brown circular lesions with yellow halos on older leaves.",
        "ai_risk": "MODERATE",
    },
    "Corn Common Rust": {
        "label": "Corn Common Rust", "label_te": "మొక్కజొన్న సాధారణ తుప్పు", "label_hi": "मक्का सामान्य जंग",
        "severity": "medium", "severity_pct": 50, "spread_risk": 55, "color": "#f59e0b",
        "pathogen": "Puccinia sorghi", "recovery_days": "10–15", "affected_area_pct": 25,
        "organic": ["Remove infected leaves.", "Sulfur dust early.", "Improve drainage."],
        "chemical": ["Propiconazole 25% EC — 1 ml/L.", "Mancozeb 75% WP — 2 g/L."],
        "prevention": ["Rust-resistant hybrids.", "Early planting."],
        "fertilizer": "Balanced NPK.", "irrigation": "Adequate moisture, no waterlogging.",
        "description": "Brick-red to dark brown oval pustules on both leaf surfaces.",
        "ai_risk": "MODERATE",
    },
    "Corn Northern Leaf Blight": {
        "label": "Corn Northern Leaf Blight", "label_te": "మొక్కజొన్న ఉత్తర ఆకు తెగులు", "label_hi": "मक्का उत्तरी पत्ती झुलसा",
        "severity": "high", "severity_pct": 70, "spread_risk": 68, "color": "#f97316",
        "pathogen": "Exserohilum turcicum", "recovery_days": "12–18", "affected_area_pct": 40,
        "organic": ["Remove infected leaves.", "Improve airflow.", "Avoid dense planting."],
        "chemical": ["Propiconazole 25% EC — 1 ml/L.", "Azoxystrobin 23% SC — 1 ml/L."],
        "prevention": ["Resistant hybrids.", "Crop rotation."],
        "fertilizer": "Balanced NPK + potassium.", "irrigation": "Avoid excessive moisture.",
        "description": "Long tan/gray cigar-shaped lesions up to 15 cm. Starts on lower leaves.",
        "ai_risk": "HIGH",
    },
    "Rice Blast": {
        "label": "Rice Blast", "label_te": "వరి బ్లాస్ట్", "label_hi": "चावल का झुलसा",
        "severity": "critical", "severity_pct": 88, "spread_risk": 90, "color": "#ef4444",
        "pathogen": "Magnaporthe oryzae", "recovery_days": "7–14", "affected_area_pct": 45,
        "organic": ["Remove and burn infected parts.", "Pseudomonas fluorescens spray.", "Increase spacing."],
        "chemical": ["Tricyclazole 75% WP — 0.6 g/L.", "Isoprothiolane 40% EC — 1.5 ml/L.", "Carbendazim 50% WP — 1 g/L."],
        "prevention": ["Blast-resistant varieties (BPT 5204, Swarna).", "Balanced nitrogen.", "Silicon application."],
        "fertilizer": "Reduce nitrogen 25%. Silicon 100 kg SiO2/ha. Potassium 60 kg/ha.",
        "irrigation": "5 cm standing water. No stress during booting.",
        "description": "Diamond eye-shaped lesions with gray centers. Can destroy entire crop.",
        "ai_risk": "CRITICAL",
    },
    "Powdery Mildew": {
        "label": "Powdery Mildew", "label_te": "పౌడరీ మిల్డ్యూ", "label_hi": "पाउडरी मिल्ड्यू",
        "severity": "medium", "severity_pct": 50, "spread_risk": 60, "color": "#f59e0b",
        "pathogen": "Erysiphe / Podosphaera spp.", "recovery_days": "10–14", "affected_area_pct": 25,
        "organic": ["Sulfur spray immediately.", "Neem oil 5 ml/L weekly.", "Improve spacing."],
        "chemical": ["Myclobutanil 10% WP — 1 g/L.", "Propiconazole 25% EC — 1 ml/L.", "Sulfur 80% WP — 3 g/L."],
        "prevention": ["Resistant varieties.", "Avoid excess nitrogen.", "Prune for airflow."],
        "fertilizer": "Balanced NPK. Reduce nitrogen.", "irrigation": "Drip only. Keep foliage dry.",
        "description": "White powdery fungal growth on upper leaf surfaces. Warm days, cool nights.",
        "ai_risk": "MODERATE",
    },
    "Leaf Rust": {
        "label": "Leaf Rust", "label_te": "ఆకు తుప్పు", "label_hi": "पत्ती जंग",
        "severity": "high", "severity_pct": 72, "spread_risk": 75, "color": "#f97316",
        "pathogen": "Puccinia spp.", "recovery_days": "10–15", "affected_area_pct": 38,
        "organic": ["Remove infected parts.", "Sulfur dust.", "Improve drainage."],
        "chemical": ["Tebuconazole 25.9% EC — 1 ml/L.", "Propiconazole 25% EC — 1 ml/L.", "Mancozeb 75% WP — 2 g/L."],
        "prevention": ["Rust-resistant varieties.", "Early sowing.", "Balanced fertilization."],
        "fertilizer": "Reduce nitrogen. Adequate potassium.", "irrigation": "Avoid excess. Allow drying.",
        "description": "Orange-brown pustules releasing rust-colored powder. Spreads in wet windy conditions.",
        "ai_risk": "HIGH",
    },
    "Bacterial Blight": {
        "label": "Bacterial Blight", "label_te": "బ్యాక్టీరియల్ బ్లైట్", "label_hi": "बैक्टीरियल ब्लाइट",
        "severity": "high", "severity_pct": 68, "spread_risk": 70, "color": "#f97316",
        "pathogen": "Xanthomonas spp.", "recovery_days": "14–21", "affected_area_pct": 35,
        "organic": ["Remove infected material.", "Copper bactericide.", "Avoid overhead irrigation."],
        "chemical": ["Copper oxychloride 50% WP — 3 g/L.", "Streptomycin 90% SP — 0.5 g/L.", "Kasugamycin 3% SL — 2 ml/L."],
        "prevention": ["Certified seeds.", "Crop rotation.", "Avoid wet field work."],
        "fertilizer": "Balanced NPK. Avoid excess nitrogen.", "irrigation": "Drip. Keep foliage dry.",
        "description": "Water-soaked lesions turning brown/yellow with bacterial ooze.",
        "ai_risk": "HIGH",
    },
    "Fungal Leaf Spot": {
        "label": "Fungal Leaf Spot", "label_te": "శిలీంధ్ర ఆకు మచ్చ", "label_hi": "फंगल पत्ती स्पॉट",
        "severity": "medium", "severity_pct": 55, "spread_risk": 50, "color": "#f59e0b",
        "pathogen": "Cercospora / Alternaria / Septoria spp.", "recovery_days": "10–14", "affected_area_pct": 25,
        "organic": ["Remove infected leaves.", "Neem oil 5 ml/L weekly.", "Improve airflow."],
        "chemical": ["Mancozeb 75% WP — 2 g/L.", "Chlorothalonil 75% WP — 2 g/L.", "Carbendazim 50% WP — 1 g/L."],
        "prevention": ["Crop rotation.", "Avoid overhead irrigation.", "Certified seeds."],
        "fertilizer": "Balanced NPK. Calcium foliar spray.", "irrigation": "Water at base only.",
        "description": "Round to irregular brown/gray spots with darker borders and yellow halos.",
        "ai_risk": "MODERATE",
    },
}

_model  = None
_scaler = None


def _load_or_train():
    """Load existing model or auto-train on synthetic data."""
    global _model, _scaler

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    if MODEL_FILE.exists() and SCALER_FILE.exists():
        import joblib
        log.info("Loading neural network from %s …", MODEL_FILE)
        _model  = joblib.load(MODEL_FILE)
        _scaler = joblib.load(SCALER_FILE)
        log.info("Neural network loaded. Classes: %d", len(CLASSES))
        return

    log.info("No model found — auto-training neural network on synthetic data …")
    _train_synthetic()


def _train_synthetic():
    """
    Train MLP neural network on synthetically generated leaf features.
    This runs in ~20 seconds and produces a working model immediately.
    Real Kaggle training: run train/train_kaggle.py
    """
    global _model, _scaler
    import joblib
    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing import StandardScaler

    np.random.seed(42)
    rng = np.random.default_rng(42)

    # Color feature profiles per class (mean + noise)
    # Features: [R_hist(16), G_hist(16), B_hist(16), R_mean, G_mean, B_mean,
    #            R_std, G_std, B_std, green_dom, brown_idx, yellow_idx,
    #            local_var, edge_density, contrast, top_green, mid_green, bot_green]
    PROFILES = {
        "Healthy":                    dict(g=0.45, r=0.25, b=0.25, g_dom=0.15, br=-0.10, yr=-0.05, edge=0.08, var=0.03),
        "Tomato Late Blight":         dict(g=0.25, r=0.35, b=0.25, g_dom=-0.05, br=0.18, yr=-0.02, edge=0.18, var=0.06),
        "Tomato Early Blight":        dict(g=0.30, r=0.35, b=0.22, g_dom=0.02, br=0.12, yr=0.05, edge=0.15, var=0.05),
        "Tomato Bacterial Spot":      dict(g=0.30, r=0.28, b=0.28, g_dom=0.03, br=0.08, yr=0.02, edge=0.20, var=0.07),
        "Tomato Leaf Mold":           dict(g=0.35, r=0.30, b=0.28, g_dom=0.08, br=0.05, yr=0.03, edge=0.12, var=0.04),
        "Tomato Yellow Leaf Curl Virus": dict(g=0.38, r=0.38, b=0.20, g_dom=0.05, br=-0.02, yr=0.18, edge=0.10, var=0.05),
        "Potato Late Blight":         dict(g=0.20, r=0.38, b=0.28, g_dom=-0.10, br=0.25, yr=-0.05, edge=0.22, var=0.08),
        "Potato Early Blight":        dict(g=0.28, r=0.38, b=0.25, g_dom=0.00, br=0.15, yr=0.03, edge=0.16, var=0.06),
        "Corn Common Rust":           dict(g=0.28, r=0.42, b=0.22, g_dom=-0.08, br=0.20, yr=0.05, edge=0.14, var=0.05),
        "Corn Northern Leaf Blight":  dict(g=0.32, r=0.35, b=0.28, g_dom=0.02, br=0.10, yr=0.02, edge=0.19, var=0.06),
        "Rice Blast":                 dict(g=0.32, r=0.30, b=0.30, g_dom=0.05, br=0.06, yr=0.01, edge=0.22, var=0.07),
        "Powdery Mildew":             dict(g=0.35, r=0.35, b=0.35, g_dom=0.00, br=0.00, yr=0.00, edge=0.10, var=0.03),
        "Leaf Rust":                  dict(g=0.28, r=0.45, b=0.22, g_dom=-0.12, br=0.22, yr=0.08, edge=0.13, var=0.05),
        "Bacterial Blight":           dict(g=0.30, r=0.30, b=0.28, g_dom=0.03, br=0.08, yr=0.00, edge=0.20, var=0.07),
        "Fungal Leaf Spot":           dict(g=0.35, r=0.30, b=0.25, g_dom=0.06, br=0.08, yr=0.02, edge=0.16, var=0.05),
    }

    X_list, y_list = [], []
    SAMPLES_PER_CLASS = 600

    for cls_idx, cls_name in enumerate(CLASSES):
        p = PROFILES[cls_name]

        for _ in range(SAMPLES_PER_CLASS):
            feat = np.zeros(63, dtype=np.float32)

            # Color histograms (48 features: bins 0–15 per channel)
            r_mean_val = float(np.clip(rng.normal(p["r"], 0.08), 0.05, 0.95))
            g_mean_val = float(np.clip(rng.normal(p["g"], 0.08), 0.05, 0.95))
            b_mean_val = float(np.clip(rng.normal(p["b"], 0.06), 0.05, 0.95))
            r_std = float(np.clip(rng.normal(0.15, 0.04), 0.05, 0.40))
            g_std = float(np.clip(rng.normal(0.15, 0.04), 0.05, 0.40))
            b_std = float(np.clip(rng.normal(0.12, 0.03), 0.05, 0.35))

            # Simulate histograms as gaussian distributions
            for ch_idx, (mean_c, std_c) in enumerate([(r_mean_val, r_std), (g_mean_val, g_std), (b_mean_val, b_std)]):
                bins = np.linspace(0, 1, 17)
                from scipy.stats import norm as snorm
                probs = snorm.pdf(bins[:-1] + 0.03125, mean_c, std_c)
                probs = probs / probs.sum()
                feat[ch_idx * 16:(ch_idx + 1) * 16] = probs.astype(np.float32)

            # Color stats
            feat[48] = r_mean_val; feat[49] = g_mean_val; feat[50] = b_mean_val
            feat[51] = r_std;      feat[52] = g_std;      feat[53] = b_std

            feat[54] = float(np.clip(rng.normal(p["g_dom"], 0.05), -0.3, 0.3))
            feat[55] = float(np.clip(rng.normal(p["br"],    0.06), -0.2, 0.4))
            feat[56] = float(np.clip(rng.normal(p["yr"],    0.05), -0.2, 0.3))

            # Texture
            feat[57] = float(np.clip(rng.normal(p["var"],  0.02), 0.001, 0.15))
            feat[58] = float(np.clip(rng.normal(p["edge"], 0.03), 0.01,  0.40))
            feat[59] = float(np.clip(rng.normal(0.6,       0.15), 0.1,   1.0))

            # Spatial
            for j in range(3):
                feat[60 + j] = float(np.clip(rng.normal(g_mean_val - 0.05 * j, 0.08), 0, 1))

            X_list.append(feat)
            y_list.append(cls_idx)

    X = np.array(X_list, dtype=np.float32)
    y = np.array(y_list, dtype=np.int32)

    # Shuffle
    idx = np.random.permutation(len(X))
    X, y = X[idx], y[idx]

    log.info("Training MLP neural network on %d synthetic samples …", len(X))

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    mlp = MLPClassifier(
        hidden_layer_sizes=(256, 128, 64),
        activation="relu",
        solver="adam",
        max_iter=500,
        random_state=42,
        early_stopping=True,
        validation_fraction=0.1,
        n_iter_no_change=20,
        learning_rate_init=0.001,
        batch_size=64,
        verbose=False,
    )
    mlp.fit(X_scaled, y)

    import joblib
    joblib.dump(mlp,    MODEL_FILE)
    joblib.dump(scaler, SCALER_FILE)
    _model  = mlp
    _scaler = scaler

    log.info("Neural network trained! Iterations: %d  Val accuracy: %.2f%%",
             mlp.n_iter_, mlp.best_validation_score_ * 100)


def _strict_leaf_check(img: "Image.Image") -> tuple[bool, str]:
    """Strict color-based leaf/non-leaf gate before neural network."""
    from PIL import Image as PILImage
    arr = np.array(img.convert("RGB").resize((96, 96)), dtype=np.float32)
    r, g, b = arr[:,:,0] / 255, arr[:,:,1] / 255, arr[:,:,2] / 255

    std  = float(np.std(arr / 255))
    mean = float(np.mean(arr / 255))

    if std < 0.04:
        if mean > 0.92: return False, "Image appears blank/white. Upload a clear leaf photo."
        if mean < 0.04: return False, "Image is too dark. Take a well-lit photo."
        return False, "Image has no detail. Upload a focused leaf photo."

    arr_hsv = np.array(img.convert("RGB").resize((96,96)).convert("HSV"), dtype=np.float32)
    hue = arr_hsv[:,:,0]; sat = arr_hsv[:,:,1]; val = arr_hsv[:,:,2]

    valid = (val > 25) & (sat > 25)
    if valid.sum() < 300:
        return False, "Image lacks plant-like colors. Upload a clear leaf photo."

    h = hue[valid]
    n = max(1, len(h))

    green_mask  = (h >= 55) & (h <= 115)
    yg_mask     = (h >= 38) & (h <= 75)
    brown_mask  = (h >= 8)  & (h <= 42)
    yellow_mask = (h >= 28) & (h <= 60)
    blue_mask   = (h >= 128) & (h <= 188)
    purple_mask = (h >= 170) & (h <= 220)
    red_mask    = (h >= 210) | (h <= 6)

    leaf_ratio    = float((green_mask | yg_mask | brown_mask | yellow_mask).sum() / n)
    nonleaf_ratio = float((blue_mask | purple_mask | red_mask).sum() / n)
    green_ratio   = float(green_mask.sum() / n)

    r_m = float(np.mean(r)); g_m = float(np.mean(g)); b_m = float(np.mean(b))
    green_dom = g_m - max(r_m, b_m)

    # Accept strong green
    if green_dom > 0.12 and green_ratio > 0.25:
        return True, ""

    # Accept strong leaf hue with low non-plant
    if leaf_ratio > 0.42 and nonleaf_ratio < 0.20:
        return True, ""

    # Accept moderate leaf + some green dominance
    if leaf_ratio > 0.28 and green_dom > 0.04 and nonleaf_ratio < 0.30:
        return True, ""

    # Brown disease leaf
    brown_dom = r_m > g_m * 1.05 and g_m > b_m * 1.08 and r_m > 0.25
    if brown_dom and float(brown_mask.sum() / n) > 0.25 and nonleaf_ratio < 0.25:
        return True, ""

    # Reject skin tone
    skin = (r_m > 0.55 and g_m > 0.38 and b_m > 0.30 and
            0.08 < r_m - g_m < 0.30 and 0.04 < g_m - b_m < 0.20)
    if skin and leaf_ratio < 0.35:
        return False, "Image appears to show skin or a person. Upload only the leaf — no hands or faces."

    # Reject strongly blue
    if nonleaf_ratio > 0.48 and leaf_ratio < 0.25:
        return False, "No plant leaf detected. Image appears to be a non-plant object."

    if nonleaf_ratio > 0.60:
        return False, "Image does not contain a plant leaf. Upload a clear crop leaf photo."

    if leaf_ratio < 0.18 and green_dom < 0.03:
        return False, "No plant leaf colors detected. Upload a close-up crop leaf photo in good lighting."

    if leaf_ratio > 0.18:
        return True, ""

    return False, "Could not detect a plant leaf. Upload a clear, well-lit close-up of a single leaf."


def predict(image_bytes: bytes, content_type: str = "image/jpeg") -> dict:
    """Run neural network disease detection on a leaf image."""
    from PIL import Image
    global _model, _scaler

    if _model is None:
        _load_or_train()

    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as e:
        raise RuntimeError(f"Cannot open image: {e}")

    is_leaf, rejection_msg = _strict_leaf_check(img)
    if not is_leaf:
        return {
            "is_leaf": False, "error": rejection_msg,
            "disease": "Not a Plant Leaf", "disease_te": "ఆకు కాదు",
            "disease_hi": "पौधे की पत्ती नहीं", "crop": "Unknown",
            "confidence": 0, "severity": "none", "severity_pct": 0,
            "spread_risk": 0, "pathogen": "N/A", "recovery_days": "N/A",
            "affected_area_pct": 0, "organic": [], "chemical": [],
            "prevention": ["Upload a clear close-up photo of a plant leaf."],
            "fertilizer": "N/A", "irrigation": "N/A",
            "raw_label": "not_a_leaf", "visual_evidence": rejection_msg,
            "additional_notes": "", "color": "#6b7280",
            "top_predictions": [], "description": "Not a plant leaf.",
            "ai_risk": "N/A",
        }

    from ml.feature_extractor import extract_features
    features = extract_features(img=img).reshape(1, -1)
    features_scaled = _scaler.transform(features)

    proba = _model.predict_proba(features_scaled)[0]
    top3_idx = np.argsort(proba)[::-1][:3]
    top_idx  = int(top3_idx[0])
    confidence = int(round(float(proba[top_idx]) * 100))

    disease   = CLASSES[top_idx]
    meta      = DISEASE_META.get(disease, DISEASE_META["Fungal Leaf Spot"]).copy()

    top3 = [{"label": CLASSES[int(i)], "confidence": int(round(float(proba[i]) * 100))}
            for i in top3_idx]

    color_map = {"none":"#22c55e","low":"#84cc16","medium":"#f59e0b","high":"#f97316","critical":"#ef4444"}
    evidence = (f"Neural network (MLP 63→256→128→64→15) analysis: "
                f"green={float(np.mean(features[0,49])):.0%} "
                f"brown={float(features[0,55]):.2f}. "
                f"Prediction: {disease} ({confidence}% confidence).")

    notes = ""
    if confidence < 60:
        notes = f"Low confidence ({confidence}%). Upload a clearer, closer, better-lit leaf photo focusing on the affected area."

    return {
        "is_leaf": True, "disease": meta["label"],
        "disease_te": meta.get("label_te",""), "disease_hi": meta.get("label_hi",""),
        "crop": meta.get("crop","Unknown"), "confidence": confidence,
        "severity": meta["severity"], "severity_pct": meta["severity_pct"],
        "spread_risk": meta["spread_risk"], "pathogen": meta["pathogen"],
        "recovery_days": meta["recovery_days"], "affected_area_pct": meta["affected_area_pct"],
        "organic": meta["organic"], "chemical": meta["chemical"],
        "prevention": meta["prevention"], "fertilizer": meta["fertilizer"],
        "irrigation": meta["irrigation"], "raw_label": disease.replace(" ","_"),
        "visual_evidence": evidence, "additional_notes": notes,
        "color": color_map.get(meta["severity"],"#f59e0b"),
        "top_predictions": top3, "description": meta.get("description",""),
        "ai_risk": meta.get("ai_risk","MODERATE"),
    }
