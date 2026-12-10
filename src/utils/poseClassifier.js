
// ==========================================
// 1. API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_POSE_API_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 10000;

export const DEFAULT_ML_MODEL = 'xgboost';


// ==========================================
// 2. SUPPORTED YOGA POSES
// ==========================================

export const ML_SUPPORTED_POSES = [
  'chair',
  'cobra',
  'downward_dog',
  'tree',
  'triangle',
  'warrior2'
];


// ==========================================
// 3. AVAILABLE MACHINE LEARNING MODELS
// ==========================================

export const ML_MODELS = [
  {
    id: 'xgboost',
    name: 'XGBoost',
    shortName: 'XGBoost'
  },
  {
    id: 'random_forest',
    name: 'Random Forest',
    shortName: 'RF'
  },
  {
    id: 'svm',
    name: 'Support Vector Machine',
    shortName: 'SVM'
  },
  {
    id: 'mlp',
    name: 'Multilayer Perceptron',
    shortName: 'MLP'
  },
  {
    id: 'knn',
    name: 'K-Nearest Neighbors',
    shortName: 'KNN'
  },
  {
    id: 'decision_tree',
    name: 'Decision Tree',
    shortName: 'DT'
  },
  {
    id: 'logistic_regression',
    name: 'Logistic Regression',
    shortName: 'LR'
  }
];


// ==========================================
// 4. VALIDATE MODEL ID
// ==========================================

export function isSupportedModel(modelId) {
  return ML_MODELS.some(
    model => model.id === modelId
  );
}

export function getModelInfo(modelId) {
  return ML_MODELS.find(
    model => model.id === modelId
  ) || null;
}


// ==========================================
// 5. VALIDATE EXPECTED POSE
// ==========================================

function validateExpectedPose(expectedPose) {

  if (
    expectedPose !== null &&
    expectedPose !== undefined &&
    !ML_SUPPORTED_POSES.includes(expectedPose)
  ) {
    throw new Error(
      `Unsupported ML pose: ${expectedPose}`
    );
  }

}


// ==========================================
// 6. NORMALIZE MEDIAPIPE LANDMARKS
// ==========================================

export function normalizePoseLandmarks(landmarks) {

  if (
    !Array.isArray(landmarks) ||
    landmarks.length !== 33
  ) {
    throw new Error(
      'Expected 33 MediaPipe landmarks'
    );
  }

  // Extract X, Y and Z coordinates.

  const coords = landmarks.map(lm => [
    Number(lm.x),
    Number(lm.y),
    Number(lm.z ?? 0)
  ]);

  // Validate all coordinates.

  if (
    coords.some(
      point => point.some(
        value => !Number.isFinite(value)
      )
    )
  ) {
    throw new Error(
      'Invalid landmark coordinates'
    );
  }

  // Calculate midpoint between two landmarks.

  const midpoint = (a, b) => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2
  ];

  // Calculate hip and shoulder centers.

  const hips = midpoint(
    coords[23],
    coords[24]
  );

  const shoulders = midpoint(
    coords[11],
    coords[12]
  );

  // Normalize scale using torso length.

  let scale = Math.hypot(
    shoulders[0] - hips[0],
    shoulders[1] - hips[1]
  );

  // Same fallback used in extract_landmarks.py.

  if (scale < 1e-6) {

    const xs = coords.map(
      point => point[0]
    );

    const ys = coords.map(
      point => point[1]
    );

    scale = Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
      1e-6
    );

  }

  const features = [];

  // Feature order must remain identical
  // to the Python training dataset.

  landmarks.forEach((lm, i) => {

    const visibility = Number(
      lm.visibility ?? 0
    );

    if (!Number.isFinite(visibility)) {
      throw new Error(
        `Invalid visibility at landmark ${i}`
      );
    }

    features.push(
      (coords[i][0] - hips[0]) / scale,
      (coords[i][1] - hips[1]) / scale,
      (coords[i][2] - hips[2]) / scale,
      visibility
    );

  });

  // Final feature validation.

  if (features.length !== 132) {
    throw new Error(
      'Expected exactly 132 landmark features'
    );
  }

  if (
    features.some(
      value => !Number.isFinite(value)
    )
  ) {
    throw new Error(
      'Normalized features contain invalid values'
    );
  }

  return features;

}


// ==========================================
// 7. COMMON API REQUEST FUNCTION
// ==========================================

async function apiRequest(
  endpoint,
  {
    method = 'GET',
    body,
    signal
  } = {}
) {

  const controller = new AbortController();

  let timedOut = false;

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (signal?.aborted) {
    controller.abort();
  } else {
    signal?.addEventListener(
      'abort',
      handleExternalAbort,
      { once: true }
    );
  }

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {

    const response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method,

        headers: body !== undefined
          ? {
              'Content-Type': 'application/json'
            }
          : undefined,

        body: body !== undefined
          ? JSON.stringify(body)
          : undefined,

        signal: controller.signal
      }
    );

    if (!response.ok) {

      let errorMessage =
        `Pose API error: ${response.status}`;

      try {

        const errorData =
          await response.json();

        if (
          typeof errorData.detail === 'string'
        ) {

          errorMessage = errorData.detail;

        } else if (errorData.detail) {

          errorMessage = JSON.stringify(
            errorData.detail
          );

        }

      } catch {
        // Keep the default HTTP error message.
      }

      throw new Error(errorMessage);

    }

    return await response.json();

  } catch (error) {

    if (timedOut) {

      throw new Error(
        'Pose API request timed out'
      );

    }

    if (error.name === 'AbortError') {
      throw error;
    }

    if (error instanceof TypeError) {

      throw new Error(
        'Cannot connect to the AI backend. ' +
        'Make sure python app.py is running.'
      );

    }

    throw error;

  } finally {

    clearTimeout(timeout);

    signal?.removeEventListener(
      'abort',
      handleExternalAbort
    );

  }

}


// ==========================================
// 8. CHECK BACKEND HEALTH
// ==========================================

export async function checkBackendHealth(signal) {

  return apiRequest(
    '/health',
    { signal }
  );

}


// ==========================================
// 9. FETCH AVAILABLE TRAINED MODELS
// ==========================================

export async function fetchAvailableModels(signal) {

  return apiRequest(
    '/models',
    { signal }
  );

}


// ==========================================
// 10. FETCH ACTUAL MODEL METRICS
// ==========================================

export async function fetchModelMetrics(signal) {

  return apiRequest(
    '/metrics',
    { signal }
  );

}


// ==========================================
// 11. PREDICT USING A SELECTED MODEL
// ==========================================

export async function predictYogaPose(
  landmarks,
  expectedPose,
  modelId = DEFAULT_ML_MODEL,
  signal
) {

  // Backward compatibility:
  // Existing calls may pass AbortSignal
  // as the third argument.

  if (
    modelId &&
    typeof modelId === 'object' &&
    typeof modelId.addEventListener === 'function' &&
    typeof modelId.aborted === 'boolean'
  ) {

    signal = modelId;

    modelId = DEFAULT_ML_MODEL;

  }

  modelId = modelId ?? DEFAULT_ML_MODEL;

  validateExpectedPose(expectedPose);

  if (!isSupportedModel(modelId)) {

    throw new Error(
      `Unsupported ML model: ${modelId}`
    );

  }

  const normalized =
    normalizePoseLandmarks(landmarks);

  const prediction = await apiRequest(
    '/predict',
    {
      method: 'POST',

      body: {
        landmarks: normalized,
        expected_pose: expectedPose ?? null,
        model_id: modelId
      },

      signal
    }
  );

  // Verify that the backend used
  // the requested model.

  if (prediction.model_id !== modelId) {

    throw new Error(
      'Backend returned an unexpected model'
    );

  }

  return prediction;

}


// ==========================================
// 12. COMPARE ALL SEVEN MODELS
// ==========================================

export async function predictAllYogaModels(
  landmarks,
  expectedPose,
  signal
) {

  validateExpectedPose(expectedPose);

  const normalized =
    normalizePoseLandmarks(landmarks);

  return apiRequest(
    '/predict-all',
    {
      method: 'POST',

      body: {
        landmarks: normalized,
        expected_pose: expectedPose ?? null
      },

      signal
    }
  );

}
