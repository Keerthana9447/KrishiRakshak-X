"""
KrishiRakshak X — 63-Dimensional Image Feature Extractor
=========================================================
Extracts color histograms (48) + texture stats (12) + spatial (3)
from leaf images for the MLP neural network classifier.
No TensorFlow/PyTorch — pure numpy + PIL.
"""
from __future__ import annotations
import io
import numpy as np
from PIL import Image, ImageFilter


def extract_features(image_bytes: bytes | None = None,
                     img: Image.Image | None = None) -> np.ndarray:
    """
    Extract 63 features from a leaf image.
    Pass either image_bytes or an already-opened PIL image.
    Returns: np.ndarray of shape (63,)
    """
    if img is None:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    else:
        img = img.convert("RGB")

    img_small = img.resize((64, 64))
    arr = np.array(img_small, dtype=np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    features = []

    # ── Color histograms per channel (16 bins each = 48 total) ───────────
    for channel in [r, g, b]:
        hist, _ = np.histogram(channel.flatten(), bins=16, range=(0, 1))
        features.extend(hist / (64 * 64))   # normalize to probability

    # ── Color statistics (9) ─────────────────────────────────────────────
    features += [float(np.mean(r)), float(np.mean(g)), float(np.mean(b))]
    features += [float(np.std(r)),  float(np.std(g)),  float(np.std(b))]

    # Green dominance, brown index, yellow index
    green_dom = float(np.mean(g) - np.maximum(r, b).mean())
    brown_idx = float(np.mean(r) - np.mean(g))           # positive = brown/red
    yellow_idx= float(np.mean(r + g) / 2 - np.mean(b))  # positive = yellow
    features += [green_dom, brown_idx, yellow_idx]

    # ── Texture features (3) ─────────────────────────────────────────────
    gray = 0.299 * r + 0.587 * g + 0.114 * b
    gray_uint = (gray * 255).astype(np.uint8)

    # Local variance (texture roughness)
    local_var = float(np.var(gray))

    # Edge density via Laplacian
    pil_gray = Image.fromarray(gray_uint, "L")
    edges = np.array(pil_gray.filter(ImageFilter.FIND_EDGES), dtype=np.float32)
    edge_density = float(np.mean(edges) / 255.0)

    # Contrast
    contrast = float(np.max(gray) - np.min(gray))
    features += [local_var, edge_density, contrast]

    # ── Spatial color distribution (3) ───────────────────────────────────
    # Ratio of leaf-like colors in top / center / bottom thirds
    h3 = 64 // 3
    for region in [arr[:h3], arr[h3:2*h3], arr[2*h3:]]:
        rr, gg, bb = region[:,:,0], region[:,:,1], region[:,:,2]
        green_frac = float(np.mean((gg > rr * 1.05) & (gg > bb * 1.05)))
        features.append(green_frac)

    assert len(features) == 63, f"Expected 63 features, got {len(features)}"
    return np.array(features, dtype=np.float32)
