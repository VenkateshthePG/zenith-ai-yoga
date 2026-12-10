
from pathlib import Path
from contextlib import asynccontextmanager
from typing import List, Optional
import json
import logging
import time

import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ==========================================
# 1. CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

MODELS_DIR = BASE_DIR / "trained_models"

METRICS_PATH = BASE_DIR / "model_metrics.json"

EXPECTED_FEATURES = 132

DEFAULT_MODEL = "xgboost"

CONFIDENCE_THRESHOLD = 0.70

MODEL_CONFIG = {
    "random_forest": {
        "name": "Random Forest",
        "file": "random_forest.joblib",
    },
    "svm": {
        "name": "Support Vector Machine",
        "file": "svm.joblib",
    },
    "knn": {
        "name": "K-Nearest Neighbors",
        "file": "knn.joblib",
    },
    "decision_tree": {
        "name": "Decision Tree",
        "file": "decision_tree.joblib",
    },
    "logistic_regression": {
        "name": "Logistic Regression",
        "file": "logistic_regression.joblib",
    },
    "mlp": {
        "name": "Multilayer Perceptron",
        "file": "mlp.joblib",
    },
    "xgboost": {
        "name": "XGBoost",
        "file": "xgboost.joblib",
    },
}

SUPPORTED_POSES = [
    "chair",
    "cobra",
    "downward_dog",
    "tree",
    "triangle",
    "warrior2",
]

loaded_models = {}

model_metrics = {}

feature_columns = []

classes = []

logger = logging.getLogger("yoga_api")


# ==========================================
# 2. LOAD MODEL PERFORMANCE METRICS
# ==========================================

def load_metrics():

    if not METRICS_PATH.exists():

        raise RuntimeError(
            f"Metrics file not found: {METRICS_PATH}"
        )

    with open(
        METRICS_PATH,
        "r",
        encoding="utf-8",
    ) as file:

        metrics = json.load(file)

    return metrics


def get_model_metrics(model_id):

    for item in model_metrics.get("models", []):

        if item.get("id") == model_id:

            return item

    return {}


# ==========================================
# 3. LOAD ALL TRAINED MODELS
# ==========================================

def load_all_models():

    global loaded_models
    global feature_columns
    global classes
    global model_metrics

    loaded_models.clear()

    feature_columns = []

    classes = []

    model_metrics = load_metrics()

    print("\n========================================")
    print("ZENITH AI YOGA - MULTI MODEL BACKEND")
    print("========================================")

    for model_id, config in MODEL_CONFIG.items():

        model_path = MODELS_DIR / config["file"]

        if not model_path.exists():

            raise RuntimeError(
                f"Model file not found: {model_path}"
            )

        # Load only trusted, locally trained files.

        saved = joblib.load(model_path)

        required_keys = [
            "model",
            "feature_columns",
            "label_encoder",
            "classes",
        ]

        for key in required_keys:

            if key not in saved:

                raise RuntimeError(
                    f"{model_id}: Missing key {key}"
                )

        model = saved["model"]

        columns = list(
            saved["feature_columns"]
        )

        label_encoder = saved["label_encoder"]

        model_classes = [
            str(label)
            for label in label_encoder.classes_
        ]

        # Validate feature count.

        if len(columns) != EXPECTED_FEATURES:

            raise RuntimeError(
                f"{model_id}: Expected "
                f"{EXPECTED_FEATURES} features, "
                f"found {len(columns)}"
            )

        if len(set(columns)) != EXPECTED_FEATURES:

            raise RuntimeError(
                f"{model_id}: Duplicate feature names"
            )

        if getattr(
            model,
            "n_features_in_",
            EXPECTED_FEATURES,
        ) != EXPECTED_FEATURES:

            raise RuntimeError(
                f"{model_id}: Invalid model input size"
            )

        # Validate supported classes.

        if set(model_classes) != set(SUPPORTED_POSES):

            raise RuntimeError(
                f"{model_id}: Unexpected pose classes"
            )

        # Verify saved class metadata.

        if list(map(str, saved["classes"])) != model_classes:

            raise RuntimeError(
                f"{model_id}: Class metadata mismatch"
            )

        # Ensure all models use identical
        # feature ordering.

        if not feature_columns:

            feature_columns = columns

        elif feature_columns != columns:

            raise RuntimeError(
                f"{model_id}: Feature order mismatch"
            )

        # Ensure identical label encoding.

        if not classes:

            classes = model_classes

        elif classes != model_classes:

            raise RuntimeError(
                f"{model_id}: Class order mismatch"
            )

        if not callable(
            getattr(model, "predict_proba", None)
        ):

            raise RuntimeError(
                f"{model_id}: predict_proba unavailable"
            )

        expected_encoded_classes = list(
            range(len(model_classes))
        )

        if list(model.classes_) != expected_encoded_classes:

            raise RuntimeError(
                f"{model_id}: Encoded class mismatch"
            )

        # Store model and associated metadata.

        loaded_models[model_id] = {
            "model": model,
            "name": config["name"],
            "feature_columns": columns,
            "label_encoder": label_encoder,
            "classes": model_classes,
        }

        metrics = get_model_metrics(model_id)

        accuracy = metrics.get("accuracy")

        print(
            f"[LOADED] {config['name']}"
            f" | Test accuracy: "
            f"{accuracy if accuracy is not None else 'N/A'}"
            f"{'%' if accuracy is not None else ''}"
        )

    print("----------------------------------------")

    print(
        "Total models loaded:",
        len(loaded_models),
    )

    print(
        "Default model:",
        DEFAULT_MODEL,
    )

    print(
        "Supported poses:",
        classes,
    )

    print(
        "Input features:",
        len(feature_columns),
    )

    print("========================================\n")


# ==========================================
# 4. APPLICATION LIFESPAN
# ==========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    load_all_models()

    try:

        yield

    finally:

        loaded_models.clear()

        print("AI Yoga backend stopped.")


# ==========================================
# 5. CREATE FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Zenith AI Yoga API",
    description=(
        "Multi-model machine learning backend "
        "for real-time yoga pose recognition"
    ),
    version="2.0.0",
    lifespan=lifespan,
)


# ==========================================
# 6. CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ==========================================
# 7. REQUEST SCHEMAS
# ==========================================

class PredictionRequest(BaseModel):

    landmarks: List[float] = Field(
        ...,
        min_length=EXPECTED_FEATURES,
        max_length=EXPECTED_FEATURES,
    )

    expected_pose: Optional[str] = None

    model_id: str = DEFAULT_MODEL


class ComparePredictionRequest(BaseModel):

    landmarks: List[float] = Field(
        ...,
        min_length=EXPECTED_FEATURES,
        max_length=EXPECTED_FEATURES,
    )

    expected_pose: Optional[str] = None


# ==========================================
# 8. RESPONSE SCHEMA
# ==========================================

class PredictionResponse(BaseModel):

    model_id: str

    model_name: str

    model_accuracy: Optional[float] = None

    predicted_pose: str

    confidence: float

    probabilities: dict[str, float]

    expected_pose: Optional[str]

    is_expected_pose: Optional[bool]

    status: str

    inference_time_ms: float

    confidence_threshold: float


# ==========================================
# 9. VALIDATE EXPECTED POSE
# ==========================================

def validate_expected_pose(expected_pose):

    if (
        expected_pose is not None
        and expected_pose not in classes
    ):

        raise HTTPException(
            status_code=422,
            detail=(
                f"Unsupported expected pose: "
                f"{expected_pose}"
            ),
        )


# ==========================================
# 10. VALIDATE LANDMARK FEATURES
# ==========================================

def prepare_features(landmarks):

    if not loaded_models:

        raise HTTPException(
            status_code=503,
            detail="Models are not loaded",
        )

    try:

        features = np.asarray(
            landmarks,
            dtype=np.float64,
        )

    except (ValueError, TypeError, OverflowError):

        raise HTTPException(
            status_code=422,
            detail="Invalid landmark features",
        )

    if features.shape != (EXPECTED_FEATURES,):

        raise HTTPException(
            status_code=422,
            detail=(
                f"Expected {EXPECTED_FEATURES} "
                f"landmark features"
            ),
        )

    if not np.all(np.isfinite(features)):

        raise HTTPException(
            status_code=422,
            detail=(
                "Landmarks contain invalid values"
            ),
        )

    # Avoid overflow in models using float32.

    if np.any(
        np.abs(features) > np.finfo(np.float32).max
    ):

        raise HTTPException(
            status_code=422,
            detail="Landmark values are out of range",
        )

    features = features.reshape(1, -1)

    # Preserve training feature names and order.

    return pd.DataFrame(
        features,
        columns=feature_columns,
    )


# ==========================================
# 11. CORE MODEL PREDICTION FUNCTION
# ==========================================

def run_prediction(
    model_id,
    features,
    expected_pose=None,
):

    if model_id not in loaded_models:

        raise HTTPException(
            status_code=404,
            detail=f"Unknown model: {model_id}",
        )

    bundle = loaded_models[model_id]

    model = bundle["model"]

    label_encoder = bundle["label_encoder"]

    metrics = get_model_metrics(model_id)

    # ======================================
    # RUN MODEL INFERENCE
    # ======================================

    start_time = time.perf_counter()

    try:

        # Use predict() so the returned class
        # matches the benchmark prediction method.

        encoded_prediction = int(
            model.predict(features)[0]
        )

        probabilities_array = np.asarray(
            model.predict_proba(features)[0],
            dtype=np.float64,
        )

        encoded_classes = np.asarray(
            model.classes_,
            dtype=int,
        )

        if (
            len(probabilities_array)
            != len(encoded_classes)
            or not np.all(
                np.isfinite(probabilities_array)
            )
            or np.any(probabilities_array < 0)
            or np.any(probabilities_array > 1)
        ):

            raise ValueError(
                "Invalid probability output"
            )

        predicted_pose = str(
            label_encoder.inverse_transform(
                [encoded_prediction]
            )[0]
        )

        decoded_classes = (
            label_encoder.inverse_transform(
                encoded_classes
            )
        )

        # Find probability of the actual
        # predicted class, not simply max().

        matching_indices = np.where(
            encoded_classes == encoded_prediction
        )[0]

        if len(matching_indices) != 1:

            raise ValueError(
                "Prediction class not found"
            )

        prediction_index = int(
            matching_indices[0]
        )

        confidence = float(
            probabilities_array[prediction_index]
        )

    except Exception:

        logger.exception(
            "Prediction failed for %s",
            model_id,
        )

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed for {model_id}",
        )

    inference_time_ms = (
        time.perf_counter() - start_time
    ) * 1000

    # ======================================
    # PREPARE CLASS PROBABILITIES
    # ======================================

    probabilities = {
        str(pose): round(float(probability), 4)
        for pose, probability in zip(
            decoded_classes,
            probabilities_array,
        )
    }

    # ======================================
    # EXPECTED POSE VERIFICATION
    # ======================================

    is_expected_pose = None

    if expected_pose is not None:

        is_expected_pose = (
            predicted_pose == expected_pose
            and confidence >= CONFIDENCE_THRESHOLD
        )

    # ======================================
    # RECOGNITION STATUS
    # ======================================

    if confidence < CONFIDENCE_THRESHOLD:

        status = "uncertain"

    elif (
        expected_pose is not None
        and predicted_pose != expected_pose
    ):

        status = "wrong_pose"

    else:

        status = "recognized"

    # ======================================
    # RETURN PREDICTION
    # ======================================

    return PredictionResponse(

        model_id=model_id,

        model_name=bundle["name"],

        model_accuracy=metrics.get(
            "accuracy"
        ),

        predicted_pose=predicted_pose,

        confidence=round(
            confidence,
            4,
        ),

        probabilities=probabilities,

        expected_pose=expected_pose,

        is_expected_pose=is_expected_pose,

        status=status,

        inference_time_ms=round(
            inference_time_ms,
            4,
        ),

        confidence_threshold=(
            CONFIDENCE_THRESHOLD
        ),

    )


# ==========================================
# 12. HOME ENDPOINT
# ==========================================

@app.get("/")
def home():

    return {
        "message": (
            "Zenith AI Yoga API is running"
        ),
        "version": "2.0.0",
        "model_loaded": bool(loaded_models),
        "total_models": len(loaded_models),
        "default_model": DEFAULT_MODEL,
        "classes": classes,
        "endpoints": [
            "/health",
            "/models",
            "/metrics",
            "/predict",
            "/predict-all",
            "/docs",
        ],
    }


# ==========================================
# 13. HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    all_loaded = (
        len(loaded_models) == len(MODEL_CONFIG)
    )

    return {
        "status": (
            "healthy"
            if all_loaded
            else "unavailable"
        ),
        "model_loaded": bool(loaded_models),
        "total_models": len(loaded_models),
        "default_model": DEFAULT_MODEL,
        "loaded_models": list(
            loaded_models.keys()
        ),
        "supported_poses": classes,
        "expected_features": EXPECTED_FEATURES,
        "confidence_threshold": (
            CONFIDENCE_THRESHOLD
        ),
    }


# ==========================================
# 14. LIST ALL AVAILABLE MODELS
# ==========================================

@app.get("/models")
def get_models():

    models = []

    for model_id, bundle in loaded_models.items():

        metrics = get_model_metrics(model_id)

        models.append({

            "id": model_id,

            "name": bundle["name"],

            "accuracy": metrics.get(
                "accuracy"
            ),

            "precision": metrics.get(
                "precision"
            ),

            "recall": metrics.get(
                "recall"
            ),

            "f1_score": metrics.get(
                "f1_score"
            ),

            "training_time": metrics.get(
                "training_time"
            ),

            "rank": metrics.get(
                "rank"
            ),

            "loaded": True,

            "is_default": (
                model_id == DEFAULT_MODEL
            ),

        })

    models.sort(
        key=lambda item: (
            item["accuracy"]
            if item["accuracy"] is not None
            else -1
        ),
        reverse=True,
    )

    return {
        "total_models": len(models),
        "default_model": DEFAULT_MODEL,
        "supported_poses": classes,
        "models": models,
    }


# ==========================================
# 15. MODEL PERFORMANCE METRICS
# ==========================================

@app.get("/metrics")
def get_metrics():

    if not model_metrics:

        raise HTTPException(
            status_code=503,
            detail="Model metrics unavailable",
        )

    return model_metrics


# ==========================================
# 16. PREDICT USING SELECTED MODEL
# ==========================================

@app.post(
    "/predict",
    response_model=PredictionResponse,
)
def predict_pose(
    request: PredictionRequest,
):

    features = prepare_features(
        request.landmarks
    )

    validate_expected_pose(
        request.expected_pose
    )

    return run_prediction(

        model_id=request.model_id,

        features=features,

        expected_pose=request.expected_pose,

    )


# ==========================================
# 17. COMPARE ALL SEVEN MODELS
# ==========================================

@app.post("/predict-all")
def predict_all(
    request: ComparePredictionRequest,
):

    features = prepare_features(
        request.landmarks
    )

    validate_expected_pose(
        request.expected_pose
    )

    results = []

    errors = []

    start_time = time.perf_counter()

    for model_id in loaded_models:

        try:

            result = run_prediction(

                model_id=model_id,

                features=features,

                expected_pose=request.expected_pose,

            )

            results.append(
                result.model_dump()
            )

        except HTTPException as error:

            errors.append({
                "model_id": model_id,
                "detail": error.detail,
            })

    if not results:

        raise HTTPException(
            status_code=500,
            detail="All model predictions failed",
        )

    total_time_ms = (
        time.perf_counter() - start_time
    ) * 1000

    # Sort by benchmark accuracy.
    # Confidence values from different models
    # are not necessarily directly comparable.

    results.sort(
        key=lambda item: (
            item["model_accuracy"]
            if item["model_accuracy"] is not None
            else -1
        ),
        reverse=True,
    )

    pose_votes = {}

    for result in results:

        pose = result["predicted_pose"]

        pose_votes[pose] = (
            pose_votes.get(pose, 0) + 1
        )

    max_votes = max(pose_votes.values())

    winning_poses = [
        pose
        for pose, votes in pose_votes.items()
        if votes == max_votes
    ]

    majority_pose = None

    if (
        len(winning_poses) == 1
        and max_votes > len(results) / 2
    ):

        majority_pose = winning_poses[0]

    agreement = (
        max_votes / len(results)
    ) * 100

    return {

        "total_models": len(loaded_models),

        "successful_predictions": len(results),

        "failed_predictions": len(errors),

        "expected_pose": request.expected_pose,

        "majority_prediction": majority_pose,

        "model_agreement": round(
            agreement,
            2,
        ),

        "pose_votes": pose_votes,

        "total_inference_time_ms": round(
            total_time_ms,
            4,
        ),

        "predictions": results,

        "errors": errors,

    }


# ==========================================
# 18. START SERVER
# ==========================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(

        app,

        host="127.0.0.1",

        port=8000,

    )
