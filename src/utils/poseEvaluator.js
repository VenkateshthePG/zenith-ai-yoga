
import {
  POSE_LANDMARKS as L,
  calculateAngle,
  calculateHorizontalTilt,
  calculateVerticalTilt,
  isVisible
} from './geometry';

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const MIN_VISIBILITY = 0.4;
const MIN_CONFIDENCE = 0.35;
const MIN_CRITERIA_COVERAGE = 0.5;
const MIN_AVAILABLE_CRITERIA = 2;

const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, value));

const average = values => {
  const valid = values.filter(Number.isFinite);

  if (!valid.length) return null;

  return (
    valid.reduce((sum, value) => sum + value, 0) /
    valid.length
  );
};

// --------------------------------------------------
// SCORING HELPERS
// --------------------------------------------------

function scoreRange(
  value,
  min,
  max,
  falloff = 3.5
) {
  if (!Number.isFinite(value)) {
    return null;
  }

  if (value >= min && value <= max) {
    return 100;
  }

  const distance =
    value < min
      ? min - value
      : value - max;

  return Math.round(
    clamp(
      100 - distance * falloff,
      0,
      100
    )
  );
}

function makeCriterion(
  id,
  label,
  value,
  min,
  max,
  feedback,
  weight = 1,
  falloff = 3.5
) {
  const score = scoreRange(
    value,
    min,
    max,
    falloff
  );

  return {
    id,
    label,

    currentAngle:
      Number.isFinite(value)
        ? Math.round(value)
        : null,

    idealAngle: Math.round((min + max) / 2),

    score,
    weight,

    status:
      score === null
        ? 'unavailable'
        : score >= 80
          ? 'good'
          : 'warning',

    feedback:
      score !== null && score < 80
        ? feedback
        : null
  };
}

// --------------------------------------------------
// DETECTION CONFIDENCE
// --------------------------------------------------

export function calculateDetectionConfidence(
  landmarks,
  keyIndices = [
    11, 12, 13, 14,
    23, 24, 25, 26, 27, 28
  ]
) {
  if (
    !Array.isArray(landmarks) ||
    landmarks.length < 33
  ) {
    return 0;
  }

  const values = keyIndices.map(index => {
    const point = landmarks[index];

    if (
      !point ||
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y)
    ) {
      return 0;
    }

    return clamp(
      Math.min(
        point.visibility ?? 1,
        point.presence ?? 1
      ),
      0,
      1
    );
  });

  return average(values) ?? 0;
}

// --------------------------------------------------
// JOINT ANGLE EXTRACTION
// --------------------------------------------------

export function extractJointAngles(
  landmarks,
  imageWidth = 1,
  imageHeight = 1
) {
  if (
    !Array.isArray(landmarks) ||
    landmarks.length < 33
  ) {
    return null;
  }

  const width =
    Number.isFinite(imageWidth) && imageWidth > 0
      ? imageWidth
      : 1;

  const height =
    Number.isFinite(imageHeight) && imageHeight > 0
      ? imageHeight
      : 1;

  // MediaPipe image landmarks are normalized.
  // Correct the X/Y aspect ratio before measuring.
  const points = landmarks.map(point => {
    if (!point) return null;

    return {
      ...point,
      x: point.x * width,
      y: point.y * height
    };
  });

  const point = index => points[index];

  const visible = index =>
    isVisible(point(index), MIN_VISIBILITY);

  const joint = (a, b, c) => {
    if (
      !visible(a) ||
      !visible(b) ||
      !visible(c)
    ) {
      return null;
    }

    return calculateAngle(
      point(a),
      point(b),
      point(c)
    );
  };

  const segmentTilt = (a, b, vertical) => {
    if (!visible(a) || !visible(b)) {
      return null;
    }

    return vertical
      ? calculateVerticalTilt(point(a), point(b))
      : calculateHorizontalTilt(point(a), point(b));
  };

  const midpoint = (a, b) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2
  });

  const shouldersVisible =
    visible(L.LEFT_SHOULDER) &&
    visible(L.RIGHT_SHOULDER);

  const hipsVisible =
    visible(L.LEFT_HIP) &&
    visible(L.RIGHT_HIP);

  let spineVertical = null;

  if (shouldersVisible && hipsVisible) {
    spineVertical = calculateVerticalTilt(
      midpoint(
        point(L.LEFT_SHOULDER),
        point(L.RIGHT_SHOULDER)
      ),
      midpoint(
        point(L.LEFT_HIP),
        point(L.RIGHT_HIP)
      )
    );
  }

  const leftKnee = joint(
    L.LEFT_HIP,
    L.LEFT_KNEE,
    L.LEFT_ANKLE
  );

  const rightKnee = joint(
    L.RIGHT_HIP,
    L.RIGHT_KNEE,
    L.RIGHT_ANKLE
  );

  const leftHip = joint(
    L.LEFT_SHOULDER,
    L.LEFT_HIP,
    L.LEFT_KNEE
  );

  const rightHip = joint(
    L.RIGHT_SHOULDER,
    L.RIGHT_HIP,
    L.RIGHT_KNEE
  );

  const leftElbow = joint(
    L.LEFT_SHOULDER,
    L.LEFT_ELBOW,
    L.LEFT_WRIST
  );

  const rightElbow = joint(
    L.RIGHT_SHOULDER,
    L.RIGHT_ELBOW,
    L.RIGHT_WRIST
  );

  const leftShoulder = joint(
    L.LEFT_ELBOW,
    L.LEFT_SHOULDER,
    L.LEFT_HIP
  );

  const rightShoulder = joint(
    L.RIGHT_ELBOW,
    L.RIGHT_SHOULDER,
    L.RIGHT_HIP
  );

  const shoulderTilt = segmentTilt(
    L.LEFT_SHOULDER,
    L.RIGHT_SHOULDER,
    false
  );

  const hipTilt = segmentTilt(
    L.LEFT_HIP,
    L.RIGHT_HIP,
    false
  );

  const armLineTilt =
    visible(L.LEFT_WRIST) &&
    visible(L.RIGHT_WRIST)
      ? calculateVerticalTilt(
          point(L.LEFT_WRIST),
          point(L.RIGHT_WRIST)
        )
      : null;

  return {
    leftKnee,
    rightKnee,
    leftHip,
    rightHip,
    leftElbow,
    rightElbow,
    leftShoulder,
    rightShoulder,
    shoulderTilt,
    hipTilt,
    spineVertical,
    armLineTilt,

    confidence:
      calculateDetectionConfidence(landmarks),

    rawLandmarks: landmarks
  };
}

// --------------------------------------------------
// UNSCORABLE RESULT
// --------------------------------------------------

function unscored(
  message,
  angles = null,
  confidence = 0,
  criteriaResults = []
) {
  return {
    score: null,
    displayScore: 'Detecting...',
    isScorable: false,

    feedback: [message],
    primaryCorrection: message,

    status: 'UNSCORED',

    confidence: Math.round(
      clamp(confidence, 0, 1) * 100
    ),

    confidenceLevel: 'low',
    criteriaResults,
    angles
  };
}

// --------------------------------------------------
// POSE EVALUATION
// --------------------------------------------------

export function evaluatePose(poseId, angles) {
  if (!angles) {
    return unscored(
      'Move into the camera frame so your body is visible.'
    );
  }

  // Simulator angles may not contain confidence.
  // Treat missing confidence as unknown, rather
  // than automatically rejecting the simulator.
  const confidence =
    Number.isFinite(angles.confidence)
      ? clamp(angles.confidence, 0, 1)
      : 1;

  if (confidence < MIN_CONFIDENCE) {
    return unscored(
      'Improve lighting and keep your body visible.',
      angles,
      confidence
    );
  }

  const {
    leftKnee,
    rightKnee,
    leftHip,
    rightHip,
    leftElbow,
    rightElbow,
    leftShoulder,
    rightShoulder,
    shoulderTilt,
    spineVertical,
    armLineTilt
  } = angles;

  const criteria = [];

  const add = (
    id,
    label,
    value,
    min,
    max,
    feedback,
    weight = 1,
    falloff = 3.5
  ) => {
    criteria.push(
      makeCriterion(
        id,
        label,
        value,
        min,
        max,
        feedback,
        weight,
        falloff
      )
    );
  };

  // -----------------------------------------------
  // 1. MOUNTAIN POSE
  // -----------------------------------------------

  switch (poseId) {
    case 'mountain': {
      add(
        'left_knee',
        'Left Leg Straightness',
        leftKnee,
        165,
        180,
        'Straighten your left leg comfortably.',
        1.2
      );

      add(
        'right_knee',
        'Right Leg Straightness',
        rightKnee,
        165,
        180,
        'Straighten your right leg comfortably.',
        1.2
      );

      add(
        'spine_vertical',
        'Spine Alignment',
        spineVertical,
        0,
        10,
        'Stand tall with your shoulders above your hips.',
        1.5
      );

      add(
        'shoulder_tilt',
        'Shoulder Level',
        shoulderTilt,
        0,
        10,
        'Keep your shoulders level and relaxed.',
        1
      );

      break;
    }

    // ---------------------------------------------
    // 2. TREE POSE
    // ---------------------------------------------

    case 'tree': {
      const standingLeg = average([
        Number.isFinite(leftKnee) ? leftKnee : null,
        Number.isFinite(rightKnee) ? rightKnee : null
      ]);

      const hasBothKnees =
        Number.isFinite(leftKnee) &&
        Number.isFinite(rightKnee);

      const standing = hasBothKnees
        ? Math.max(leftKnee, rightKnee)
        : standingLeg;

      const bent = hasBothKnees
        ? Math.min(leftKnee, rightKnee)
        : null;

      add(
        'standing_leg',
        'Standing Leg',
        standing,
        160,
        180,
        'Keep your supporting leg comfortably straight.',
        1.5
      );

      add(
        'bent_leg',
        'Raised Leg Bend',
        bent,
        45,
        110,
        'Bend your raised leg while maintaining balance.',
        1.4
      );

      add(
        'torso_balance',
        'Torso Balance',
        spineVertical,
        0,
        12,
        'Keep your torso upright and steady.',
        1.3
      );

      break;
    }

    // ---------------------------------------------
    // 3. WARRIOR II
    // ---------------------------------------------

    case 'warrior2': {
      const hasBothKnees =
        Number.isFinite(leftKnee) &&
        Number.isFinite(rightKnee);

      const front = hasBothKnees
        ? Math.min(leftKnee, rightKnee)
        : null;

      const back = hasBothKnees
        ? Math.max(leftKnee, rightKnee)
        : null;

      add(
        'front_knee',
        'Front Knee Bend',
        front,
        85,
        115,
        'Adjust your front knee bend comfortably.',
        1.6
      );

      add(
        'back_leg',
        'Back Leg Extension',
        back,
        160,
        180,
        'Keep your back leg comfortably extended.',
        1.4
      );

      add(
        'arms_horizontal',
        'Arm Elevation',
        average([
          leftShoulder,
          rightShoulder
        ]),
        80,
        105,
        'Extend both arms around shoulder height.',
        1.3
      );

      add(
        'torso_centered',
        'Torso Alignment',
        spineVertical,
        0,
        15,
        'Keep your torso comfortably upright.',
        1.2
      );

      break;
    }

    // ---------------------------------------------
    // 4. CHAIR POSE
    // ---------------------------------------------

    case 'chair': {
      add(
        'knees_squat',
        'Knee Bend',
        average([
          leftKnee,
          rightKnee
        ]),
        100,
        135,
        'Bend your knees to a comfortable depth.',
        1.5
      );

      add(
        'hip_hinge',
        'Hip Hinge',
        average([
          leftHip,
          rightHip
        ]),
        95,
        135,
        'Hinge gently from your hips.',
        1.4
      );

      add(
        'arms_raised',
        'Arms Raised',
        average([
          leftShoulder,
          rightShoulder
        ]),
        145,
        180,
        'Reach your arms upward without straining.',
        1.2
      );

      break;
    }

    // ---------------------------------------------
    // 5. TRIANGLE POSE
    // ---------------------------------------------

    case 'triangle': {
      add(
        'front_leg_straight',
        'Leg Extension',
        average([
          leftKnee,
          rightKnee
        ]),
        160,
        180,
        'Keep both legs comfortably extended.',
        1.4
      );

      add(
        'arms_vertical_line',
        'Arm Alignment',
        armLineTilt,
        0,
        20,
        'Extend one arm upward and the other downward.',
        1.4
      );

      add(
        'torso_side_bend',
        'Torso Side Extension',
        spineVertical,
        40,
        80,
        'Extend your torso sideways comfortably.',
        1.3
      );

      break;
    }

    // ---------------------------------------------
    // 6. COBRA POSE
    // ---------------------------------------------

    case 'cobra': {
      add(
        'spine_extension',
        'Chest Lift',
        average([
          leftHip,
          rightHip
        ]),
        115,
        155,
        'Lift your chest gently without straining your lower back.',
        1.5
      );

      add(
        'elbow_bend',
        'Elbow Bend',
        average([
          leftElbow,
          rightElbow
        ]),
        105,
        160,
        'Keep your elbows comfortable and shoulders relaxed.',
        1.3
      );

      add(
        'legs_grounded',
        'Leg Extension',
        average([
          leftKnee,
          rightKnee
        ]),
        155,
        180,
        'Keep your legs comfortably extended.',
        1.2
      );

      break;
    }

    // ---------------------------------------------
    // 7. DOWNWARD DOG
    // ---------------------------------------------

    case 'downward_dog': {
      add(
        'hip_apex_angle',
        'Inverted V Hip Angle',
        average([
          leftHip,
          rightHip
        ]),
        65,
        105,
        'Move your hips gently upward and backward.',
        1.6
      );

      add(
        'arms_spine_line',
        'Arm and Spine Alignment',
        average([
          leftShoulder,
          rightShoulder
        ]),
        150,
        180,
        'Lengthen through your arms and spine.',
        1.4
      );

      add(
        'legs_straightness',
        'Leg Extension',
        average([
          leftKnee,
          rightKnee
        ]),
        145,
        180,
        'Keep a comfortable bend in your knees if needed.',
        1.2
      );

      break;
    }

    default:
      return unscored(
        'Select a supported yoga pose.',
        angles,
        confidence
      );
  }

  // --------------------------------------------------
  // CRITERIA COVERAGE
  // --------------------------------------------------

  const valid = criteria.filter(
    item => Number.isFinite(item.score)
  );

  const coverage =
    criteria.length > 0
      ? valid.length / criteria.length
      : 0;

  const requiredCount = Math.min(
    criteria.length,
    MIN_AVAILABLE_CRITERIA
  );

  // Wrong alignment is NOT the same as missing data.
  // Reject only when too few criteria can be measured.
  if (
    valid.length < requiredCount ||
    coverage < MIN_CRITERIA_COVERAGE
  ) {
    return unscored(
      'Keep the important joints visible to measure your pose.',
      angles,
      confidence,
      criteria
    );
  }

  // --------------------------------------------------
  // WEIGHTED ACCURACY
  // --------------------------------------------------

  const totalWeight = valid.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  if (totalWeight <= 0) {
    return unscored(
      'Not enough measurements are available.',
      angles,
      confidence,
      criteria
    );
  }

  const weightedScore = valid.reduce(
    (sum, item) =>
      sum + item.score * item.weight,
    0
  ) / totalWeight;

  let finalScore = Math.round(
    clamp(weightedScore, 0, 100)
  );

  // Missing measurements must not be treated
  // as proof of perfect alignment.
  if (coverage < 1) {
    finalScore = Math.min(finalScore, 85);
  }

  // --------------------------------------------------
  // FEEDBACK
  // --------------------------------------------------

  const warnings = valid
    .filter(
      item =>
        item.score < 80 &&
        item.feedback
    )
    .sort((a, b) => a.score - b.score);

  const primaryCorrection =
    warnings[0]?.feedback ||
    (
      coverage < 1
        ? 'Keep your full body visible for a more complete evaluation.'
        : 'Good alignment. Maintain a comfortable position.'
    );

  const status =
    finalScore >= 85
      ? 'EXCELLENT'
      : finalScore >= 65
        ? 'GOOD'
        : 'ADJUSTING';

  const confidenceLevel =
    confidence >= 0.75
      ? 'high'
      : confidence >= 0.5
        ? 'medium'
        : 'low';

  return {
    score: finalScore,
    displayScore: `${finalScore}%`,
    isScorable: true,

    feedback: warnings
      .map(item => item.feedback)
      .filter(Boolean),

    primaryCorrection,
    status,

    confidence: Math.round(confidence * 100),
    confidenceLevel,

    coverage,
    criteriaResults: criteria,
    angles
  };
}
