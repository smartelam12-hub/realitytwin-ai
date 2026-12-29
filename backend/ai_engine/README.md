# AI Engine (Phase 4 Target)

- `preprocessing/`: Dataset cleaning, normalization, spatial joins
- `training/`: Train & cross-validate Random Forest and XGBoost classifiers
- `prediction/`: Load versioned `.joblib` artifacts for FastAPI inference
- `saved_models/`: Local artifact storage (ignored by Git)

Until real labeled datasets are imported in Phase 3/4, the API uses the transparent deterministic baseline in `app/services/demo_data.py`.
