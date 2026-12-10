
from pathlib import Path
import json
import urllib.request
import urllib.error

import pandas as pd
import numpy as np


# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

CSV_PATH = BASE_DIR / "landmarks.csv"

API_URL = "http://127.0.0.1:8000"

EXPECTED_FEATURES = 132

EXPECTED_MODELS = 7

POSE_CLASSES = [
    "chair",
    "cobra",
    "downward_dog",
    "tree",
    "triangle",
    "warrior2",
]


# ==========================================
# API REQUEST HELPER
# ==========================================

def api_request(endpoint, payload=None):

    url = API_URL + endpoint

    if payload is None:

        request = urllib.request.Request(url)

    else:

        request = urllib.request.Request(
            url,
            data=json.dumps(
                payload,
                allow_nan=False,
            ).encode("utf-8"),
            headers={
                "Content-Type": "application/json"
            },
            method="POST",
        )

    try:

        with urllib.request.urlopen(
            request,
            timeout=60,
        ) as response:

            return json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.HTTPError as error:

        detail = error.read().decode("utf-8")

        raise RuntimeError(
            f"HTTP {error.code}: {detail}"
        ) from error

    except urllib.error.URLError as error:

        raise RuntimeError(
            "Cannot connect to the API. "
            "Make sure app.py is running."
        ) from error


# ==========================================
# CHECK BACKEND
# ==========================================

def check_backend():

    health = api_request("/health")

    print("\n" + "=" * 75)
    print("ZENITH AI YOGA - API TEST")
    print("=" * 75)

    print("Backend status:", health["status"])

    print(
        "Models loaded:",
        health["total_models"],
    )

    print(
        "Default model:",
        health["default_model"],
    )

    if health["status"] != "healthy":

        raise RuntimeError(
            "Backend is not healthy."
        )

    if health["total_models"] != EXPECTED_MODELS:

        raise RuntimeError(
            "Expected seven loaded models."
        )

    return health


# ==========================================
# LOAD DATASET
# ==========================================

def load_dataset():

    if not CSV_PATH.exists():

        raise FileNotFoundError(
            f"Dataset not found: {CSV_PATH}"
        )

    df = pd.read_csv(CSV_PATH)

    feature_columns = [
        f"landmark_{i}_{axis}"
        for i in range(33)
        for axis in [
            "x",
            "y",
            "z",
            "visibility",
        ]
    ]

    actual_columns = [
        column
        for column in df.columns
        if column.startswith("landmark_")
    ]

    if actual_columns != feature_columns:

        raise RuntimeError(
            "Dataset feature order mismatch."
        )

    if len(feature_columns) != EXPECTED_FEATURES:

        raise RuntimeError(
            "Expected 132 landmark features."
        )

    df[feature_columns] = (
        df[feature_columns]
        .apply(
            pd.to_numeric,
            errors="coerce",
        )
    )

    df = df.replace(
        [np.inf, -np.inf],
        np.nan,
    )

    df = df.dropna(
        subset=["label", *feature_columns]
    )

    print("Valid dataset samples:", len(df))

    print(
        "Feature count:",
        len(feature_columns),
    )

    return df, feature_columns


# ==========================================
# TEST SINGLE MODEL ENDPOINT
# ==========================================

def test_single_model(
    features,
    expected_pose,
    model_id,
):

    result = api_request(
        "/predict",
        {
            "landmarks": features,
            "expected_pose": expected_pose,
            "model_id": model_id,
        },
    )

    if result["model_id"] != model_id:

        raise RuntimeError(
            "Incorrect model returned."
        )

    if result["expected_pose"] != expected_pose:

        raise RuntimeError(
            "Expected pose mismatch."
        )

    print("\nSingle model endpoint: PASS")

    print(
        "Model:",
        result["model_name"],
    )

    print(
        "Predicted pose:",
        result["predicted_pose"],
    )

    print(
        "Confidence:",
        f"{result['confidence'] * 100:.2f}%",
    )

    return result


# ==========================================
# TEST ALL MODELS
# ==========================================

def test_all_models(
    features,
    expected_pose,
):

    payload = {
        "landmarks": features,
        "expected_pose": expected_pose,
    }

    response = api_request(
        "/predict-all",
        payload,
    )

    print("\n" + "-" * 90)

    print(
        "EXPECTED POSE:",
        expected_pose.upper(),
    )

    print("-" * 90)

    print(
        f"{'Model':<27}"
        f"{'Prediction':<17}"
        f"{'Confidence':<13}"
        f"{'Status':<15}"
        f"{'Time (ms)':>12}"
    )

    print("-" * 90)

    correct = 0

    for prediction in response["predictions"]:

        name = prediction["model_name"]

        pose = prediction["predicted_pose"]

        confidence = (
            prediction["confidence"] * 100
        )

        status = prediction["status"]

        inference_time = (
            prediction["inference_time_ms"]
        )

        if pose == expected_pose:

            correct += 1

        print(
            f"{name:<27}"
            f"{pose:<17}"
            f"{confidence:<12.2f}%"
            f"{status:<15}"
            f"{inference_time:>12.4f}"
        )

    print("-" * 90)

    print(
        "Successful predictions:",
        response["successful_predictions"],
    )

    print(
        "Failed predictions:",
        response["failed_predictions"],
    )

    print(
        "Correct classifications:",
        f"{correct}/{EXPECTED_MODELS}",
    )

    print(
        "Majority prediction:",
        response["majority_prediction"],
    )

    print(
        "Model agreement:",
        f"{response['model_agreement']:.2f}%",
    )

    print(
        "Total inference time:",
        f"{response['total_inference_time_ms']:.2f} ms",
    )

    if response["errors"]:

        print(
            "Prediction errors:",
            response["errors"],
        )

    return response


# ==========================================
# MAIN TEST
# ==========================================

def main():

    health = check_backend()

    df, feature_columns = load_dataset()

    total_requests = 0

    total_success = 0

    total_correct = 0

    single_test_completed = False

    for pose in POSE_CLASSES:

        pose_samples = df[
            df["label"] == pose
        ]

        if pose_samples.empty:

            raise RuntimeError(
                f"No dataset samples for {pose}"
            )

        sample = pose_samples.sample(
            n=1,
            random_state=42,
        ).iloc[0]

        features = (
            sample[feature_columns]
            .astype(float)
            .tolist()
        )

        if not single_test_completed:

            test_single_model(
                features,
                pose,
                health["default_model"],
            )

            single_test_completed = True

        response = test_all_models(
            features,
            pose,
        )

        total_requests += EXPECTED_MODELS

        total_success += (
            response["successful_predictions"]
        )

        total_correct += sum(
            prediction["predicted_pose"] == pose
            for prediction
            in response["predictions"]
        )

    print("\n" + "=" * 75)

    print("FINAL API TEST SUMMARY")

    print("=" * 75)

    print(
        "Total poses tested:",
        len(POSE_CLASSES),
    )

    print(
        "Total models tested:",
        EXPECTED_MODELS,
    )

    print(
        "Total expected predictions:",
        total_requests,
    )

    print(
        "Successful predictions:",
        total_success,
    )

    print(
        "Failed predictions:",
        total_requests - total_success,
    )

    print(
        "Correct sample classifications:",
        total_correct,
    )

    if total_success == total_requests:

        print("\nALL MODEL API TESTS PASSED")

    else:

        print("\nSOME MODEL API TESTS FAILED")

    print(
        "\nNote: These are API smoke tests, "
        "not independent model accuracy tests."
    )

    print("=" * 75)


if __name__ == "__main__":

    main()
