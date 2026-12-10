
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
)

BASE_DIR = Path(__file__).resolve().parent

CSV_PATH = BASE_DIR / "landmarks.csv"
MODEL_PATH = BASE_DIR / "yoga_pose_model.joblib"

# 1. Load dataset
df = pd.read_csv(CSV_PATH)

feature_columns = [
    col for col in df.columns
    if col.startswith("landmark_")
]

if len(feature_columns) != 132:
    raise ValueError(
        f"Expected 132 landmark features, "
        f"found {len(feature_columns)}"
    )

# 2. Clean dataset
df = df.dropna(
    subset=["label"] + feature_columns
).copy()

df[feature_columns] = df[
    feature_columns
].apply(pd.to_numeric, errors="coerce")

df = df.replace(
    [np.inf, -np.inf], np.nan
).dropna(subset=feature_columns)

# Remove identical landmark samples.
df = df.drop_duplicates(
    subset=feature_columns
)

print("Dataset after cleaning:", df.shape)
print("\nClass distribution:")
print(df["label"].value_counts())

if df["label"].nunique() < 2:
    raise ValueError(
        "At least two pose classes are required."
    )

# 3. Prepare features and labels
X = df[feature_columns]
y = df["label"]

# 4. Split training and testing data
X_train, X_test, y_train, y_test = (
    train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=42,
        stratify=y,
    )
)

print("\nTraining samples:", len(X_train))
print("Testing samples:", len(X_test))

# 5. Train Random Forest
model = RandomForestClassifier(
    n_estimators=300,
    max_depth=20,
    min_samples_leaf=2,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1,
)

print("\nTraining model...")

model.fit(X_train, y_train)

print("Training completed!")

# 6. Evaluate model
predictions = model.predict(X_test)

accuracy = accuracy_score(
    y_test, predictions
)

print("\nTEST ACCURACY:")
print(f"{accuracy * 100:.2f}%")

print("\nCLASSIFICATION REPORT:")
print(
    classification_report(
        y_test,
        predictions,
        zero_division=0,
    )
)

print("\nCONFUSION MATRIX:")
print("Class order:", list(model.classes_))
print(
    confusion_matrix(
        y_test,
        predictions,
        labels=model.classes_,
    )
)

# 7. Save trained model and feature order
joblib.dump(
    {
        "model": model,
        "feature_columns": feature_columns,
        "classes": list(model.classes_),
    },
    MODEL_PATH,
)

print("\nModel saved to:")
print(MODEL_PATH)
