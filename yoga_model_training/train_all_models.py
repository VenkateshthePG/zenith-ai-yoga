
from pathlib import Path
import json
import time

import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier

from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)

from xgboost import XGBClassifier

# ==========================================
# 1. FILE PATHS
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

CSV_PATH = BASE_DIR / "landmarks.csv"
MODELS_DIR = BASE_DIR / "trained_models"
METRICS_PATH = BASE_DIR / "model_metrics.json"

MODELS_DIR.mkdir(exist_ok=True)

# ==========================================
# 2. LOAD DATASET
# ==========================================

print("\nLoading dataset...")

df = pd.read_csv(CSV_PATH)

original_samples = len(df)

feature_columns = [
    col for col in df.columns
    if col.startswith("landmark_")
]

if len(feature_columns) != 132:
    raise ValueError(
        f"Expected 132 features, found {len(feature_columns)}"
    )

# ==========================================
# 3. DATA CLEANING
# ==========================================

df = df.dropna(
    subset=["label"] + feature_columns
).copy()

df[feature_columns] = df[feature_columns].apply(
    pd.to_numeric,
    errors="coerce"
)

df = df.replace(
    [np.inf, -np.inf], np.nan
).dropna(subset=feature_columns)

df["label"] = df["label"].astype(str).str.strip()

df = df[df["label"] != ""]

df = df.drop_duplicates(
    subset=feature_columns
)

print("\nOriginal samples:", original_samples)
print("Cleaned samples:", len(df))
print("Number of features:", len(feature_columns))

print("\nClass distribution:")
print(df["label"].value_counts())

if df["label"].nunique() < 2:
    raise ValueError("At least two pose classes are required.")

if df["label"].value_counts().min() < 2:
    raise ValueError(
        "Every pose class must contain at least two samples."
    )

# ==========================================
# 4. FEATURES AND LABELS
# ==========================================

X = df[feature_columns]

label_encoder = LabelEncoder()

y = label_encoder.fit_transform(df["label"])

classes = label_encoder.classes_.tolist()

print("\nYoga pose classes:", classes)

# ==========================================
# 5. TRAIN-TEST SPLIT
# ==========================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y,
)

print("\nTraining samples:", len(X_train))
print("Testing samples:", len(X_test))

if len(np.unique(y_train)) != len(classes):
    raise ValueError("Training split is missing pose classes.")

if len(np.unique(y_test)) != len(classes):
    raise ValueError(
        "Test split is missing pose classes. Add more samples."
    )

# ==========================================
# 6. DEFINE ALL SEVEN MODELS
# ==========================================

models = {

    "random_forest": (
        "Random Forest",
        RandomForestClassifier(
            n_estimators=300,
            max_depth=20,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
        )
    ),

    "svm": (
        "Support Vector Machine",
        Pipeline([
            ("scaler", StandardScaler()),
            ("model", SVC(
                kernel="rbf",
                C=10,
                gamma="scale",
                probability=True,
                class_weight="balanced",
                random_state=42,
            ))
        ])
    ),

    "knn": (
        "K-Nearest Neighbors",
        Pipeline([
            ("scaler", StandardScaler()),
            ("model", KNeighborsClassifier(
                n_neighbors=5,
                weights="distance",
                n_jobs=-1,
            ))
        ])
    ),

    "decision_tree": (
        "Decision Tree",
        DecisionTreeClassifier(
            max_depth=20,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=42,
        )
    ),

    "logistic_regression": (
        "Logistic Regression",
        Pipeline([
            ("scaler", StandardScaler()),
            ("model", LogisticRegression(
                max_iter=3000,
                class_weight="balanced",
                random_state=42,
            ))
        ])
    ),

    "mlp": (
        "Multilayer Perceptron",
        Pipeline([
            ("scaler", StandardScaler()),
            ("model", MLPClassifier(
                hidden_layer_sizes=(128, 64),
                activation="relu",
                solver="adam",
                max_iter=1000,
                random_state=42,
            ))
        ])
    ),

    "xgboost": (
        "XGBoost",
        XGBClassifier(
            n_estimators=300,
            max_depth=6,
            learning_rate=0.1,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="mlogloss",
            random_state=42,
            n_jobs=-1,
        )
    ),
}

# ==========================================
# 7. TRAIN AND EVALUATE ALL MODELS
# ==========================================

results = []

for index, (model_id, model_info) in enumerate(
    models.items(), start=1
):

    model_name, model = model_info

    print("\n" + "=" * 60)
    print(f"TRAINING MODEL {index}/{len(models)}")
    print(model_name)
    print("=" * 60)

    # Measure training time
    start_time = time.perf_counter()

    model.fit(X_train, y_train)

    training_time = time.perf_counter() - start_time

    # Measure prediction time
    prediction_start = time.perf_counter()

    predictions = model.predict(X_test)

    prediction_time = (
        time.perf_counter() - prediction_start
    )

    # Evaluation metrics
    accuracy = accuracy_score(
        y_test, predictions
    )

    precision = precision_score(
        y_test,
        predictions,
        average="macro",
        zero_division=0,
    )

    recall = recall_score(
        y_test,
        predictions,
        average="macro",
        zero_division=0,
    )

    f1 = f1_score(
        y_test,
        predictions,
        average="macro",
        zero_division=0,
    )

    matrix = confusion_matrix(
        y_test,
        predictions,
        labels=list(range(len(classes))),
    )

    report = classification_report(
        y_test,
        predictions,
        labels=list(range(len(classes))),
        target_names=classes,
        output_dict=True,
        zero_division=0,
    )

    # Save trained model
    model_path = MODELS_DIR / f"{model_id}.joblib"

    joblib.dump(
        {
            "model": model,
            "feature_columns": feature_columns,
            "label_encoder": label_encoder,
            "classes": classes,
        },
        model_path,
    )

    # Store evaluation results
    result = {
        "id": model_id,
        "name": model_name,
        "accuracy": round(float(accuracy * 100), 2),
        "precision": round(float(precision * 100), 2),
        "recall": round(float(recall * 100), 2),
        "f1_score": round(float(f1 * 100), 2),
        "training_time": round(training_time, 4),
        "prediction_time": round(prediction_time, 4),
        "prediction_time_per_sample_ms": round(
            prediction_time / len(X_test) * 1000, 4
        ),
        "confusion_matrix": matrix.tolist(),
        "classification_report": report,
        "model_file": model_path.name,
    }

    results.append(result)

    print(f"Accuracy: {accuracy * 100:.2f}%")
    print(f"Precision: {precision * 100:.2f}%")
    print(f"Recall: {recall * 100:.2f}%")
    print(f"F1 Score: {f1 * 100:.2f}%")
    print(f"Training Time: {training_time:.4f} seconds")
    print(f"Prediction Time: {prediction_time:.4f} seconds")
    print("Model saved:", model_path)

# ==========================================
# 8. RANK MODELS BY TEST ACCURACY
# ==========================================

results.sort(
    key=lambda item: item["accuracy"],
    reverse=True
)

best_model = results[0]

for rank, result in enumerate(results, start=1):
    result["rank"] = rank

# ==========================================
# 9. GENERATE JSON FOR WEBSITE
# ==========================================

metrics = {
    "project": "Zenith AI Yoga",
    "total_models": len(results),
    "original_samples": original_samples,
    "total_samples": len(df),
    "training_samples": len(X_train),
    "testing_samples": len(X_test),
    "total_features": len(feature_columns),
    "total_classes": len(classes),
    "classes": classes,
    "train_split": 80,
    "test_split": 20,
    "metric_average": "macro",
    "best_model": best_model["name"],
    "best_model_id": best_model["id"],
    "best_accuracy": best_model["accuracy"],
    "models": results,
}

with open(METRICS_PATH, "w", encoding="utf-8") as file:
    json.dump(metrics, file, indent=4, allow_nan=False)

# ==========================================
# 10. PRINT FINAL COMPARISON
# ==========================================

print("\n" + "=" * 75)
print("FINAL MODEL PERFORMANCE COMPARISON")
print("=" * 75)

summary = pd.DataFrame([
    {
        "Rank": item["rank"],
        "Model": item["name"],
        "Accuracy (%)": item["accuracy"],
        "Precision (%)": item["precision"],
        "Recall (%)": item["recall"],
        "F1 Score (%)": item["f1_score"],
    }
    for item in results
])

print(summary.to_string(index=False))

print("\nBest performing model:", best_model["name"])
print("Best test accuracy:", best_model["accuracy"], "%")

print("\nAll seven models trained successfully!")

print("\nModels saved in:")
print(MODELS_DIR)

print("\nWebsite metrics saved in:")
print(METRICS_PATH)