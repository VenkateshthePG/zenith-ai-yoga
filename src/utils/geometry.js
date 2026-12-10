
/**
 * MediaPipe Pose geometry utilities.
 * Supports 33 landmarks and reliable 2D joint angles.
 */

export const POSE_LANDMARKS = {
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32
};

export const POSE_CONNECTIONS = [
  [11, 12], [12, 24], [24, 23], [23, 11],
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22],
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32],
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10], [11, 0], [12, 0]
];

export const isValidPoint = point =>
  point &&
  Number.isFinite(point.x) &&
  Number.isFinite(point.y);

export function isVisible(point, threshold = 0.5) {
  return Boolean(
    isValidPoint(point) &&
    (point.visibility ?? 1) >= threshold &&
    (point.presence ?? 1) >= threshold
  );
}

/**
 * Returns an angle in degrees or null when
 * the measurement cannot be calculated.
 *
 * The input should be in a consistent coordinate
 * system. For normalized image landmarks, use
 * pixel-scaled X/Y coordinates first.
 */
export function calculateAngle(a, b, c) {
  if (
    !isValidPoint(a) ||
    !isValidPoint(b) ||
    !isValidPoint(c)
  ) {
    return null;
  }

  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;

  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);

  if (magAB < 1e-8 || magCB < 1e-8) {
    return null;
  }

  const cosine = Math.max(
    -1,
    Math.min(
      1,
      (abx * cbx + aby * cby) /
        (magAB * magCB)
    )
  );

  return Math.round(
    Math.acos(cosine) * 180 / Math.PI
  );
}

export function calculateHorizontalTilt(a, b) {
  if (!isValidPoint(a) || !isValidPoint(b)) {
    return null;
  }

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  if (Math.hypot(dx, dy) < 1e-8) {
    return null;
  }

  return Math.round(
    Math.atan2(Math.abs(dy), Math.abs(dx)) *
      180 / Math.PI
  );
}

export function calculateVerticalTilt(top, bottom) {
  if (
    !isValidPoint(top) ||
    !isValidPoint(bottom)
  ) {
    return null;
  }

  const dx = top.x - bottom.x;
  const dy = top.y - bottom.y;

  if (Math.hypot(dx, dy) < 1e-8) {
    return null;
  }

  return Math.round(
    Math.atan2(Math.abs(dx), Math.abs(dy)) *
      180 / Math.PI
  );
}

export function smoothLandmarks(
  current,
  previous,
  alpha = 0.45
) {
  if (!Array.isArray(current)) return [];

  if (
    !Array.isArray(previous) ||
    previous.length !== current.length
  ) {
    return current;
  }

  const factor = Math.max(
    0,
    Math.min(1, alpha)
  );

  return current.map((point, index) => {
    const old = previous[index];

    if (!isValidPoint(point)) return point;
    if (!isValidPoint(old)) return point;

    // Do not smooth a landmark that has
    // become unreliable.
    if (!isVisible(point, 0.3)) {
      return point;
    }

    return {
      ...point,
      x: factor * point.x +
        (1 - factor) * old.x,
      y: factor * point.y +
        (1 - factor) * old.y,
      z:
        Number.isFinite(point.z) &&
        Number.isFinite(old.z)
          ? factor * point.z +
            (1 - factor) * old.z
          : point.z
    };
  });
}

export function areLandmarksVisible(
  landmarks,
  keyIndices = [11, 12, 23, 24, 25, 26],
  threshold = 0.5
) {
  if (
    !Array.isArray(landmarks) ||
    landmarks.length < 33
  ) {
    return false;
  }

  return keyIndices.every(index =>
    isVisible(landmarks[index], threshold)
  );
}
