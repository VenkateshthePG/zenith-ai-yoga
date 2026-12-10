
from pathlib import Path
import csv
import urllib.request

import cv2
import mediapipe as mp
import numpy as np


# ==========================================
# 1. CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

DATASET_DIR = BASE_DIR / "dataset"

OUTPUT_CSV = BASE_DIR / "landmarks.csv"
REPORT_CSV = BASE_DIR / "extraction_report.csv"

MODEL_PATH = BASE_DIR / "pose_landmarker_lite.task"

MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/"
    "pose_landmarker/pose_landmarker_lite/"
    "float16/1/pose_landmarker_lite.task"
)

POSE_CLASSES = [
    "tree",
    "warrior2",
    "cobra",
    "downward_dog",
    "triangle",
    "chair",
]

IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".bmp",
}

NUM_LANDMARKS = 33

# The model should be reasonably confident
# before accepting a detected pose.
MIN_POSE_CONFIDENCE = 0.5


# ==========================================
# 2. DOWNLOAD MEDIAPIPE MODEL
# ==========================================

def download_model():
    if MODEL_PATH.exists() and MODEL_PATH.stat().st_size > 0:
        print("MediaPipe model already exists.")
        return

    print("\nDownloading MediaPipe Pose Landmarker model...")

    try:
        urllib.request.urlretrieve(
            MODEL_URL,
            str(MODEL_PATH)
        )

        print("Model downloaded successfully.")

    except Exception as error:
        if MODEL_PATH.exists():
            MODEL_PATH.unlink()

        raise RuntimeError(
            "Could not download the MediaPipe model. "
            "Check your internet connection."
        ) from error


# ==========================================
# 3. READ IMAGE
# ==========================================

def read_image(image_path):
    """
    Reads an image using OpenCV.

    Returns an RGB NumPy array or None.
    """

    try:
        image_bytes = np.fromfile(
            str(image_path),
            dtype=np.uint8
        )

        image_bgr = cv2.imdecode(
            image_bytes,
            cv2.IMREAD_COLOR
        )

        if image_bgr is None:
            return None

        image_rgb = cv2.cvtColor(
            image_bgr,
            cv2.COLOR_BGR2RGB
        )

        return image_rgb

    except Exception:
        return None


# ==========================================
# 4. NORMALIZE LANDMARKS
# ==========================================

def normalize_landmarks(landmarks):
    """
    Normalize pose coordinates relative to
    the center of the hips and torso size.

    This helps reduce differences caused by
    camera framing and person size.

    Returns 132 numerical features:
    33 landmarks x (x, y, z, visibility).
    """

    coordinates = np.array(
        [
            [lm.x, lm.y, lm.z]
            for lm in landmarks
        ],
        dtype=np.float32
    )

    visibility = np.array(
        [
            lm.visibility
            if lm.visibility is not None
            else 0.0
            for lm in landmarks
        ],
        dtype=np.float32
    )

    # MediaPipe landmark indices:
    # 11 = left shoulder
    # 12 = right shoulder
    # 23 = left hip
    # 24 = right hip

    left_shoulder = coordinates[11]
    right_shoulder = coordinates[12]

    left_hip = coordinates[23]
    right_hip = coordinates[24]

    hip_center = (
        left_hip + right_hip
    ) / 2.0

    shoulder_center = (
        left_shoulder + right_shoulder
    ) / 2.0

    # Move the hip center to the origin.
    centered = coordinates - hip_center

    # Use torso length to normalize scale.
    torso_size = np.linalg.norm(
        shoulder_center[:2] - hip_center[:2]
    )

    # Fallback if torso size is too small.
    if torso_size < 1e-6:
        body_width = (
            np.max(coordinates[:, 0])
            - np.min(coordinates[:, 0])
        )

        body_height = (
            np.max(coordinates[:, 1])
            - np.min(coordinates[:, 1])
        )

        torso_size = max(
            body_width,
            body_height,
            1e-6
        )

    normalized = centered / torso_size

    # Combine coordinates and visibility.
    combined = np.column_stack(
        (normalized, visibility)
    )

    features = combined.flatten().tolist()

    return features


# ==========================================
# 5. CREATE CSV COLUMN NAMES
# ==========================================

def create_csv_header():
    header = [
        "label",
        "image_path",
    ]

    for i in range(NUM_LANDMARKS):
        header.extend([
            f"landmark_{i}_x",
            f"landmark_{i}_y",
            f"landmark_{i}_z",
            f"landmark_{i}_visibility",
        ])

    return header


# ==========================================
# 6. GET ALL IMAGES
# ==========================================

def get_images(folder):
    images = []

    if not folder.exists():
        return images

    for file_path in folder.rglob("*"):
        if (
            file_path.is_file()
            and file_path.suffix.lower()
            in IMAGE_EXTENSIONS
        ):
            images.append(file_path)

    return sorted(images)


# ==========================================
# 7. EXTRACT POSE LANDMARKS
# ==========================================

def extract_pose(image_rgb, landmarker):
    """
    Run MediaPipe on one image.

    Returns:
        features, status
    """

    try:
        image_rgb = np.ascontiguousarray(
            image_rgb
        )

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=image_rgb
        )

        result = landmarker.detect(mp_image)

        if not result.pose_landmarks:
            return None, "no_pose_detected"

        # Use the first detected person.
        landmarks = result.pose_landmarks[0]

        if len(landmarks) != NUM_LANDMARKS:
            return None, "invalid_landmark_count"

        features = normalize_landmarks(
            landmarks
        )

        if len(features) != 132:
            return None, "invalid_feature_count"

        if not np.all(np.isfinite(features)):
            return None, "non_finite_features"

        return features, "success"

    except Exception as error:
        return None, f"error: {str(error)}"


# ==========================================
# 8. PROCESS DATASET
# ==========================================

def process_dataset(landmarker):
    print("\n" + "=" * 55)
    print("AI YOGA TRAINER - LANDMARK EXTRACTION")
    print("=" * 55)

    print(f"\nDataset: {DATASET_DIR}")

    total_images = 0
    total_success = 0
    total_skipped = 0

    with open(
        OUTPUT_CSV,
        "w",
        newline="",
        encoding="utf-8"
    ) as data_file, open(
        REPORT_CSV,
        "w",
        newline="",
        encoding="utf-8"
    ) as report_file:

        data_writer = csv.writer(data_file)
        report_writer = csv.writer(report_file)

        data_writer.writerow(
            create_csv_header()
        )

        report_writer.writerow([
            "label",
            "image_path",
            "status",
        ])

        for pose_class in POSE_CLASSES:

            pose_folder = (
                DATASET_DIR / pose_class
            )

            print("\n" + "-" * 55)
            print(f"Processing: {pose_class}")
            print("-" * 55)

            if not pose_folder.exists():
                print(
                    f"WARNING: Folder not found: "
                    f"{pose_folder}"
                )
                continue

            images = get_images(pose_folder)

            print(
                f"Images found: {len(images)}"
            )

            class_success = 0
            class_skipped = 0

            for index, image_path in enumerate(
                images,
                start=1
            ):

                total_images += 1

                relative_path = (
                    image_path.relative_to(BASE_DIR)
                )

                image_rgb = read_image(
                    image_path
                )

                if image_rgb is None:
                    features = None
                    status = "image_read_failed"

                else:
                    features, status = extract_pose(
                        image_rgb,
                        landmarker
                    )

                if features is not None:

                    data_writer.writerow([
                        pose_class,
                        str(relative_path),
                        *features,
                    ])

                    class_success += 1
                    total_success += 1

                else:

                    class_skipped += 1
                    total_skipped += 1

                report_writer.writerow([
                    pose_class,
                    str(relative_path),
                    status,
                ])

                if (
                    index % 25 == 0
                    or index == len(images)
                ):
                    print(
                        f"  {index}/{len(images)} "
                        f"images processed"
                    )

            print(
                f"\n{pose_class} results:"
            )

            print(
                f"  Successful: {class_success}"
            )

            print(
                f"  Skipped: {class_skipped}"
            )

    print("\n" + "=" * 55)
    print("EXTRACTION COMPLETED")
    print("=" * 55)

    print(f"\nTotal images: {total_images}")
    print(f"Successful: {total_success}")
    print(f"Skipped: {total_skipped}")

    print(f"\nTraining CSV: {OUTPUT_CSV}")
    print(f"Report CSV: {REPORT_CSV}")

    if total_success == 0:
        print(
            "\nWARNING: No landmarks were extracted. "
            "Check your dataset folders and images."
        )


# ==========================================
# 9. MAIN FUNCTION
# ==========================================

def main():

    if not DATASET_DIR.exists():
        print(
            f"ERROR: Dataset folder not found:\n"
            f"{DATASET_DIR}"
        )
        return

    download_model()

    BaseOptions = mp.tasks.BaseOptions

    PoseLandmarker = (
        mp.tasks.vision.PoseLandmarker
    )

    PoseLandmarkerOptions = (
        mp.tasks.vision.PoseLandmarkerOptions
    )

    VisionRunningMode = (
        mp.tasks.vision.RunningMode
    )

    options = PoseLandmarkerOptions(
        base_options=BaseOptions(
            model_asset_path=str(MODEL_PATH)
        ),
        running_mode=VisionRunningMode.IMAGE,
        num_poses=1,
        min_pose_detection_confidence=MIN_POSE_CONFIDENCE,
        min_pose_presence_confidence=MIN_POSE_CONFIDENCE,
    )

    with PoseLandmarker.create_from_options(
        options
    ) as landmarker:

        process_dataset(landmarker)


if __name__ == "__main__":
    main()
