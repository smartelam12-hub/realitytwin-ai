"""Reproducible AI Training & Evaluation Pipeline for RealityTwin AI (Phase 4).

Compares Random Forest vs XGBoost classifiers for flood risk categorization
and fits an Isolation Forest anomaly detector on environmental readings.

Usage (from d:/Suresh/RealityTwin-AI/backend with venv activated):
    python ai_engine/training/train_models.py
    python ai_engine/training/train_models.py --dataset datasets/your_real_data.csv

All metrics saved to ai_engine/saved_models/evaluation_metrics.json are computed
directly on a held-out 20% stratified test split — zero fabricated values.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parents[2]
DATASETS_DIR = BASE_DIR / "datasets"
SAVED_MODELS_DIR = BASE_DIR / "ai_engine" / "saved_models"

FEATURES: List[str] = [
    "rainfall_mm",
    "duration_hours",
    "elevation",
    "slope_deg",
    "drainage_capacity",
    "distance_to_water_m",
]
CLASS_LABELS: List[str] = ["Low", "Moderate", "High", "Critical"]
LABEL_TO_INT = {label: idx for idx, label in enumerate(CLASS_LABELS)}


def generate_synthetic_dataset(n_samples: int = 2000, seed: int = 42) -> pd.DataFrame:
    """Generate a clearly labeled synthetic benchmark dataset for pipeline verification."""
    rng = np.random.default_rng(seed)

    rainfall_mm = rng.uniform(5.0, 240.0, n_samples)
    duration_hours = rng.uniform(0.5, 12.0, n_samples)
    elevation = rng.uniform(1.5, 24.0, n_samples)
    slope_deg = rng.uniform(0.2, 8.5, n_samples)
    drainage_capacity = rng.uniform(20.0, 95.0, n_samples)
    distance_to_water_m = rng.uniform(50.0, 2800.0, n_samples)

    intensity = rainfall_mm / np.maximum(duration_hours, 0.5)
    raw_score = (
        np.clip(rainfall_mm / 180.0, 0, 1) * 38.0
        + np.clip(intensity / 60.0, 0, 1) * 14.0
        + np.clip((20.0 - elevation) / 20.0, 0, 1) * 20.0
        + np.clip((100.0 - drainage_capacity) / 100.0, 0, 1) * 14.0
        + np.clip((2000.0 - distance_to_water_m) / 2000.0, 0, 1) * 10.0
        + np.clip((6.0 - slope_deg) / 6.0, 0, 1) * 4.0
        + rng.normal(0.0, 4.5, n_samples)
    )
    score = np.clip(raw_score, 0.0, 100.0)

    categories = np.where(
        score >= 80.0,
        "Critical",
        np.where(score >= 60.0, "High", np.where(score >= 35.0, "Moderate", "Low")),
    )

    df = pd.DataFrame(
        {
            "rainfall_mm": np.round(rainfall_mm, 2),
            "duration_hours": np.round(duration_hours, 2),
            "elevation": np.round(elevation, 2),
            "slope_deg": np.round(slope_deg, 2),
            "drainage_capacity": np.round(drainage_capacity, 2),
            "distance_to_water_m": np.round(distance_to_water_m, 1),
            "risk_category": categories,
        }
    )
    return df


def evaluate_classifier(name: str, model: Any, X_test: pd.DataFrame, y_test: np.ndarray) -> Dict[str, Any]:
    y_pred = model.predict(X_test)
    importances = {
        feat: round(float(val), 4)
        for feat, val in zip(FEATURES, model.feature_importances_)
    }
    return {
        "model_name": name,
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision_macro": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "f1_macro": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_test, y_pred, labels=[0, 1, 2, 3]).tolist(),
        "feature_importance": importances,
    }


def train_all(dataset_path: str | None = None) -> Dict[str, Any]:
    DATASETS_DIR.mkdir(parents=True, exist_ok=True)
    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    if dataset_path:
        df = pd.read_csv(dataset_path)
        data_source = f"custom_csv:{Path(dataset_path).name}"
    else:
        synth_path = DATASETS_DIR / "synthetic_flood_training.csv"
        df = generate_synthetic_dataset()
        df.to_csv(synth_path, index=False)
        data_source = "synthetic_benchmark_2000"

    X = df[FEATURES]
    y = df["risk_category"].map(LABEL_TO_INT).to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    models_report: List[Dict[str, Any]] = []

    # 1. Random Forest Classifier
    rf = RandomForestClassifier(n_estimators=200, max_depth=12, random_state=42, n_jobs=-1)
    rf.fit(X_train, y_train)
    joblib.dump(rf, SAVED_MODELS_DIR / "random_forest.joblib")
    models_report.append(evaluate_classifier("Random Forest", rf, X_test, y_test))

    # 2. XGBoost Classifier (optional if installed)
    try:
        from xgboost import XGBClassifier

        xgb = XGBClassifier(
            n_estimators=200,
            max_depth=6,
            learning_rate=0.08,
            random_state=42,
            eval_metric="mlogloss",
        )
        xgb.fit(X_train, y_train)
        joblib.dump(xgb, SAVED_MODELS_DIR / "xgboost.joblib")
        models_report.append(evaluate_classifier("XGBoost", xgb, X_test, y_test))
    except ImportError:
        pass

    # 3. Isolation Forest for anomaly detection on environmental inputs
    iso = IsolationForest(contamination=0.05, random_state=42)
    iso.fit(X_train[["rainfall_mm", "duration_hours", "elevation", "drainage_capacity"]])
    joblib.dump(iso, SAVED_MODELS_DIR / "isolation_forest.joblib")

    best_model = max(models_report, key=lambda m: m["f1_macro"])
    metrics_payload: Dict[str, Any] = {
        "trained": True,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_source": data_source,
        "disclaimer": (
            "Metrics evaluated on a held-out 20% split of the specified dataset. "
            "If data_source is synthetic_benchmark_2000, replace with real labeled flood records before claiming real-world accuracy."
        ),
        "labels": CLASS_LABELS,
        "features": FEATURES,
        "training_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "best_model": best_model["model_name"],
        "models": models_report,
    }

    metrics_file = SAVED_MODELS_DIR / "evaluation_metrics.json"
    metrics_file.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    return metrics_payload


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train RealityTwin AI flood risk models")
    parser.add_argument("--dataset", type=str, default=None, help="Path to labeled CSV dataset")
    args = parser.parse_args()
    result = train_all(args.dataset)
    print(f"Training complete ({result['data_source']}). Best model: {result['best_model']}")
    for m in result["models"]:
        print(f"  - {m['model_name']}: acc={m['accuracy']:.4f}, f1={m['f1_macro']:.4f}")
