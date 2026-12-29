"""Model loader & inference wrapper for Phase 4 AI Prediction Engine."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, Optional

SAVED_MODELS_DIR = Path(__file__).resolve().parents[1] / "saved_models"
CLASS_LABELS = ["Low", "Moderate", "High", "Critical"]
FEATURES = [
    "rainfall_mm",
    "duration_hours",
    "elevation",
    "slope_deg",
    "drainage_capacity",
    "distance_to_water_m",
]


def load_evaluation_metrics() -> Dict[str, Any]:
    metrics_path = SAVED_MODELS_DIR / "evaluation_metrics.json"
    if not metrics_path.exists():
        return {
            "trained": False,
            "data_source": "none",
            "labels": CLASS_LABELS,
            "features": FEATURES,
            "models": [],
            "disclaimer": (
                "No trained model artifacts found yet. Run "
                "`python ai_engine/training/train_models.py` inside backend/ venv "
                "to train Random Forest and XGBoost and generate real held-out evaluation metrics."
            ),
        }
    return json.loads(metrics_path.read_text(encoding="utf-8"))


def predict_with_saved_model(
    rainfall_mm: float,
    duration_hours: float,
    elevation: float,
    slope_deg: float,
    drainage_capacity: float,
    distance_to_water_m: float,
) -> Optional[Dict[str, Any]]:
    """Run inference with best saved joblib model if present, else return None."""
    xgb_path = SAVED_MODELS_DIR / "xgboost.joblib"
    rf_path = SAVED_MODELS_DIR / "random_forest.joblib"
    model_path = xgb_path if xgb_path.exists() else rf_path if rf_path.exists() else None
    if model_path is None:
        return None

    try:
        import joblib
        import pandas as pd

        model = joblib.load(model_path)
        X = pd.DataFrame(
            [
                {
                    "rainfall_mm": rainfall_mm,
                    "duration_hours": duration_hours,
                    "elevation": elevation,
                    "slope_deg": slope_deg,
                    "drainage_capacity": drainage_capacity,
                    "distance_to_water_m": distance_to_water_m,
                }
            ]
        )
        pred_idx = int(model.predict(X)[0])
        probs = model.predict_proba(X)[0]
        # Convert probability distribution to 0-100 continuous risk index
        weighted_score = float(probs[0] * 18 + probs[1] * 48 + probs[2] * 72 + probs[3] * 92)
        importances = {f: round(float(v), 4) for f, v in zip(FEATURES, model.feature_importances_)}
        return {
            "model_name": "xgboost_classifier" if model_path == xgb_path else "random_forest_classifier",
            "risk_category": CLASS_LABELS[pred_idx],
            "risk_score": round(weighted_score, 1),
            "confidence": round(float(probs[pred_idx]), 4),
            "feature_importance": importances,
        }
    except Exception:
        return None
