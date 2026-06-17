"""
KrishiRakshak X — Kaggle PlantVillage Neural Network Training
==============================================================
Trains a real MLP neural network on the PlantVillage dataset.

STEP 1 — Setup Kaggle credentials:
    pip install kaggle
    # Download kaggle.json from https://www.kaggle.com/account
    mkdir ~/.kaggle && cp kaggle.json ~/.kaggle/ && chmod 600 ~/.kaggle/kaggle.json

STEP 2 — Download dataset:
    kaggle datasets download -d abdallahalidev/plantvillage-dataset
    unzip plantvillage-dataset.zip -d datasets/

STEP 3 — Run training:
    cd backend
    python train/train_kaggle.py --data_dir datasets/PlantVillage

STEP 4 — Model saved at:
    backend/ml/model/mlp_classifier.joblib
    backend/ml/model/scaler.joblib

The trained model replaces the synthetic one automatically.
"""
import argparse
import logging
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s — %(message)s")
log = logging.getLogger("kaggle_train")


def parse_args():
    p = argparse.ArgumentParser(description="Train KrishiRakshak X neural network on PlantVillage")
    p.add_argument("--data_dir", default="datasets/PlantVillage", help="Path to PlantVillage dataset root")
    p.add_argument("--max_per_class", type=int, default=800, help="Max images per class (for speed)")
    p.add_argument("--test_split",    type=float, default=0.2)
    p.add_argument("--hidden_layers", default="256,128,64")
    p.add_argument("--max_iter",      type=int, default=300)
    return p.parse_args()


# Map PlantVillage folder names → our 15 disease classes
PV_TO_CLASS = {
    "Tomato_Late_blight":                            "Tomato Late Blight",
    "Tomato__Late_blight":                           "Tomato Late Blight",
    "Tomato_Early_blight":                           "Tomato Early Blight",
    "Tomato__Early_blight":                          "Tomato Early Blight",
    "Tomato_Bacterial_spot":                         "Tomato Bacterial Spot",
    "Tomato__Bacterial_spot":                        "Tomato Bacterial Spot",
    "Tomato_Leaf_Mold":                              "Tomato Leaf Mold",
    "Tomato__Leaf_Mold":                             "Tomato Leaf Mold",
    "Tomato_Septoria_leaf_spot":                     "Fungal Leaf Spot",
    "Tomato__Septoria_leaf_spot":                    "Fungal Leaf Spot",
    "Tomato_Spider_mites_Two-spotted_spider_mite":   "Fungal Leaf Spot",
    "Tomato__Spider_mites Two-spotted_spider_mite":  "Fungal Leaf Spot",
    "Tomato_Target_Spot":                            "Fungal Leaf Spot",
    "Tomato__Target_Spot":                           "Fungal Leaf Spot",
    "Tomato_Tomato_Yellow_Leaf_Curl_Virus":          "Tomato Yellow Leaf Curl Virus",
    "Tomato__Tomato_Yellow_Leaf_Curl_Virus":         "Tomato Yellow Leaf Curl Virus",
    "Tomato_Tomato_mosaic_virus":                    "Bacterial Blight",
    "Tomato__Tomato_mosaic_virus":                   "Bacterial Blight",
    "Tomato_healthy":                                "Healthy",
    "Tomato__healthy":                               "Healthy",
    "Potato_Early_blight":                           "Potato Early Blight",
    "Potato___Early_blight":                         "Potato Early Blight",
    "Potato_Late_blight":                            "Potato Late Blight",
    "Potato___Late_blight":                          "Potato Late Blight",
    "Potato_healthy":                                "Healthy",
    "Potato___healthy":                              "Healthy",
    "Corn_Common_rust":                              "Corn Common Rust",
    "Corn_(maize)___Common_rust_":                   "Corn Common Rust",
    "Corn_Northern_Leaf_Blight":                     "Corn Northern Leaf Blight",
    "Corn_(maize)___Northern_Leaf_Blight":           "Corn Northern Leaf Blight",
    "Corn_Cercospora_leaf_spot Gray_leaf_spot":      "Fungal Leaf Spot",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": "Fungal Leaf Spot",
    "Corn_healthy":                                  "Healthy",
    "Corn_(maize)___healthy":                        "Healthy",
    "Apple_scab":                                    "Fungal Leaf Spot",
    "Apple___Apple_scab":                            "Fungal Leaf Spot",
    "Apple_Black_rot":                               "Bacterial Blight",
    "Apple___Black_rot":                             "Bacterial Blight",
    "Apple_Cedar_apple_rust":                        "Leaf Rust",
    "Apple___Cedar_apple_rust":                      "Leaf Rust",
    "Apple_healthy":                                 "Healthy",
    "Apple___healthy":                               "Healthy",
    "Grape_Black_rot":                               "Bacterial Blight",
    "Grape___Black_rot":                             "Bacterial Blight",
    "Grape_Esca_(Black_Measles)":                    "Fungal Leaf Spot",
    "Grape___Esca_(Black_Measles)":                  "Fungal Leaf Spot",
    "Grape_Leaf_blight_(Isariopsis_Leaf_Spot)":      "Bacterial Blight",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)":    "Bacterial Blight",
    "Grape_healthy":                                 "Healthy",
    "Grape___healthy":                               "Healthy",
    "Strawberry_Leaf_scorch":                        "Fungal Leaf Spot",
    "Strawberry___Leaf_scorch":                      "Fungal Leaf Spot",
    "Strawberry_healthy":                            "Healthy",
    "Strawberry___healthy":                          "Healthy",
    "Peach_Bacterial_spot":                          "Tomato Bacterial Spot",
    "Peach___Bacterial_spot":                        "Tomato Bacterial Spot",
    "Peach_healthy":                                 "Healthy",
    "Pepper_bell_Bacterial_spot":                    "Bacterial Blight",
    "Pepper,_bell___Bacterial_spot":                 "Bacterial Blight",
    "Pepper_bell_healthy":                           "Healthy",
    "Pepper,_bell___healthy":                        "Healthy",
    "Squash_Powdery_mildew":                         "Powdery Mildew",
    "Squash___Powdery_mildew":                       "Powdery Mildew",
    "Cherry_Powdery_mildew":                         "Powdery Mildew",
    "Cherry_(including_sour)___Powdery_mildew":      "Powdery Mildew",
    "Cherry_healthy":                                "Healthy",
    "Cherry_(including_sour)___healthy":             "Healthy",
    "Blueberry_healthy":                             "Healthy",
    "Blueberry___healthy":                           "Healthy",
    "Raspberry_healthy":                             "Healthy",
    "Raspberry___healthy":                           "Healthy",
    "Soybean_healthy":                               "Healthy",
    "Soybean___healthy":                             "Healthy",
    "Orange_Haunglongbing_(Citrus_greening)":        "Bacterial Blight",
    "Orange___Haunglongbing_(Citrus_greening)":      "Bacterial Blight",
}

CLASSES = [
    "Healthy", "Tomato Late Blight", "Tomato Early Blight",
    "Tomato Bacterial Spot", "Tomato Leaf Mold", "Tomato Yellow Leaf Curl Virus",
    "Potato Late Blight", "Potato Early Blight", "Corn Common Rust",
    "Corn Northern Leaf Blight", "Rice Blast", "Powdery Mildew",
    "Leaf Rust", "Bacterial Blight", "Fungal Leaf Spot",
]
CLASS_TO_IDX = {c: i for i, c in enumerate(CLASSES)}


def main():
    args = parse_args()
    data_dir = Path(args.data_dir)

    if not data_dir.exists():
        log.error("Dataset not found at: %s", data_dir)
        log.error("Run: kaggle datasets download -d abdallahalidev/plantvillage-dataset")
        log.error("     unzip plantvillage-dataset.zip -d datasets/")
        sys.exit(1)

    import numpy as np
    from ml.feature_extractor import extract_features
    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing   import StandardScaler
    from sklearn.model_selection import train_test_split
    from sklearn.metrics         import classification_report, accuracy_score
    from PIL import Image
    import joblib
    import random

    log.info("Scanning dataset at %s …", data_dir)
    X_list, y_list = [], []
    skipped = 0

    img_dirs = [d for d in sorted(data_dir.rglob("*")) if d.is_dir()]
    log.info("Found %d directories", len(img_dirs))

    for cls_dir in img_dirs:
        # Try to map folder name to our class
        folder = cls_dir.name
        mapped = PV_TO_CLASS.get(folder)
        if mapped is None:
            # Fuzzy match
            folder_lower = folder.lower().replace("-","_").replace(" ","_")
            for k, v in PV_TO_CLASS.items():
                if k.lower().replace("-","_").replace(" ","_") in folder_lower:
                    mapped = v
                    break
        if mapped is None:
            continue

        cls_idx = CLASS_TO_IDX.get(mapped)
        if cls_idx is None:
            continue

        img_files = list(cls_dir.glob("*.jpg")) + list(cls_dir.glob("*.JPG")) + \
                    list(cls_dir.glob("*.png")) + list(cls_dir.glob("*.jpeg"))

        if not img_files:
            continue

        random.shuffle(img_files)
        img_files = img_files[:args.max_per_class]

        log.info("  Class '%s' → %d | %d images", folder, cls_idx, len(img_files))

        for img_path in img_files:
            try:
                img = Image.open(img_path).convert("RGB")
                feat = extract_features(img=img)
                X_list.append(feat)
                y_list.append(cls_idx)
            except Exception as e:
                skipped += 1

    if len(X_list) == 0:
        log.error("No images loaded! Check dataset path and folder names.")
        sys.exit(1)

    X = np.array(X_list, dtype=np.float32)
    y = np.array(y_list, dtype=np.int32)
    log.info("Total samples: %d | Classes present: %s | Skipped: %d",
             len(X), sorted(set(y)), skipped)

    # Split
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=args.test_split,
                                               stratify=y, random_state=42)
    log.info("Train: %d | Test: %d", len(X_tr), len(X_te))

    # Scale
    scaler  = StandardScaler()
    X_tr_s  = scaler.fit_transform(X_tr)
    X_te_s  = scaler.transform(X_te)

    # Neural network
    hidden = tuple(int(h) for h in args.hidden_layers.split(","))
    log.info("Training MLP %s → %s → 15 classes …", (63,), hidden)

    mlp = MLPClassifier(
        hidden_layer_sizes=hidden,
        activation="relu", solver="adam",
        max_iter=args.max_iter, random_state=42,
        early_stopping=True, validation_fraction=0.1,
        n_iter_no_change=20, learning_rate_init=0.001,
        batch_size=64, verbose=True,
    )
    mlp.fit(X_tr_s, y_tr)

    y_pred = mlp.predict(X_te_s)
    acc    = accuracy_score(y_te, y_pred)
    log.info("Test Accuracy: %.2f%%", acc * 100)
    log.info("\n%s", classification_report(y_te, y_pred,
             target_names=[CLASSES[i] for i in sorted(set(y_te))]))

    # Save
    model_dir = ROOT / "ml" / "model"
    model_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(mlp,    model_dir / "mlp_classifier.joblib")
    joblib.dump(scaler, model_dir / "scaler.joblib")
    log.info("✅ Model saved → %s", model_dir)
    log.info("   Restart backend to use the Kaggle-trained model.")


if __name__ == "__main__":
    main()
