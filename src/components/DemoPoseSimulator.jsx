
import React, {
  useState,
  useEffect
} from 'react';

import {
  SlidersHorizontal,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Activity
} from 'lucide-react';

import { POSE_LANDMARKS } from '../utils/geometry';

/* ==========================================
   SIMULATOR PRESETS
========================================== */

const DEFAULT_PRESET = {
  knee: 175,
  hip: 175,
  elbow: 175,
  shoulder: 0,
  spine: 0
};

function getPosePreset(poseId, calibrated = false) {
  switch (poseId) {
    case 'warrior2':
      return {
        knee: 95,
        hip: 110,
        elbow: 175,
        shoulder: 0,
        spine: 0
      };

    case 'chair':
      return {
        knee: 110,
        hip: 105,
        elbow: calibrated ? 155 : 160,
        shoulder: 0,
        spine: calibrated ? 8 : 12
      };

    case 'tree':
      return {
        knee: 50,
        hip: calibrated ? 165 : 160,
        elbow: calibrated ? 75 : 80,
        shoulder: 0,
        spine: 0
      };

    case 'goddess':
      if (!calibrated) {
        return {
          knee: 105,
          hip: 110,
          elbow: 90,
          shoulder: 0,
          spine: 0
        };
      }

      return { ...DEFAULT_PRESET };

    default:
      return { ...DEFAULT_PRESET };
  }
}

const DEVIATION_PRESET = {
  knee: 140,
  hip: 140,
  elbow: 120,
  shoulder: 15,
  spine: 18
};

/* ==========================================
   SLIDER COMPONENT
========================================== */

function AngleSlider({
  label,
  description,
  value,
  min,
  max,
  minLabel,
  maxLabel,
  onChange
}) {
  const sliderId = React.useId();

  return (
    <div className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-4">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <label
            htmlFor={sliderId}
            className="block text-xs font-semibold text-[#243247]"
          >
            {label}
          </label>

          {description && (
            <p className="mt-1 text-[11px] leading-relaxed text-[#8995A5]">
              {description}
            </p>
          )}
        </div>

        <span className="shrink-0 rounded-md border border-[#DFE6EF] bg-white px-2.5 py-1 font-mono text-sm font-bold text-[#243B60]">
          {value}°
        </span>

      </div>

      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step="1"
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
        className="mt-4 w-full cursor-pointer accent-[#416B9C]"
      />

      <div className="mt-2 flex justify-between gap-3 text-[10px] text-[#8995A5]">
        <span>{minLabel}</span>
        <span className="text-right">{maxLabel}</span>
      </div>

    </div>
  );
}

/* ==========================================
   MAIN SIMULATOR
========================================== */

export default function DemoPoseSimulator({
  pose,
  onSimulatedAnglesUpdate,
  onClose
}) {
  const poseId = pose?.id || 'mountain';

  const [kneeAngle, setKneeAngle] = useState(175);
  const [hipAngle, setHipAngle] = useState(175);
  const [elbowAngle, setElbowAngle] = useState(175);
  const [shoulderTilt, setShoulderTilt] = useState(0);
  const [spineTilt, setSpineTilt] = useState(0);

  const [activePreset, setActivePreset] = useState('default');

  const applyPreset = (preset, presetName) => {
    setKneeAngle(preset.knee);
    setHipAngle(preset.hip);
    setElbowAngle(preset.elbow);
    setShoulderTilt(preset.shoulder);
    setSpineTilt(preset.spine);
    setActivePreset(presetName);
  };

  /* RESET WHEN POSE CHANGES */
  useEffect(() => {
    const preset = getPosePreset(poseId);

    setKneeAngle(preset.knee);
    setHipAngle(preset.hip);
    setElbowAngle(preset.elbow);
    setShoulderTilt(preset.shoulder);
    setSpineTilt(preset.spine);
    setActivePreset('default');
  }, [poseId]);

  /* SEND SYNTHETIC DATA TO TRAINER */
  useEffect(() => {
    const syntheticLandmarks = generateSyntheticPose(
      poseId,
      kneeAngle,
      hipAngle,
      elbowAngle,
      shoulderTilt,
      spineTilt
    );

    const syntheticAngles = {
      leftKnee: kneeAngle,
      rightKnee:
        poseId === 'warrior2' || poseId === 'tree'
          ? 175
          : kneeAngle,

      leftHip: hipAngle,
      rightHip: hipAngle,

      leftElbow: elbowAngle,
      rightElbow: elbowAngle,

      leftShoulder: poseId === 'chair' ? 155 : 90,
      rightShoulder: poseId === 'chair' ? 155 : 90,

      shoulderTilt,
      hipTilt: 0,
      spineVertical: spineTilt,

      rawLandmarks: syntheticLandmarks
    };

    onSimulatedAnglesUpdate?.(syntheticAngles);
  }, [
    poseId,
    kneeAngle,
    hipAngle,
    elbowAngle,
    shoulderTilt,
    spineTilt,
    onSimulatedAnglesUpdate
  ]);

  const handleManualChange = (setter, value) => {
    setter(value);
    setActivePreset('custom');
  };

  const snapToPerfect = () => {
    applyPreset(
      getPosePreset(poseId, true),
      'calibrated'
    );
  };

  const snapToDeviation = () => {
    applyPreset(
      DEVIATION_PRESET,
      'deviation'
    );
  };

  const resetSimulation = () => {
    applyPreset(
      getPosePreset(poseId),
      'default'
    );
  };

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex items-start gap-3">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#416B9C]">
            <SlidersHorizontal size={18} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#17263E]">
              Interactive pose simulator
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-[#758296]">
              Test AI posture feedback without using your camera.
            </p>
          </div>

        </div>

        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D8E3EF] bg-[#F1F6FB] px-2.5 py-1.5 text-[11px] font-semibold text-[#416B9C]">
          <Activity size={13} />
          Simulation mode
        </span>

      </div>

      {/* ACTIVE POSE */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F9FAFC] px-4 py-3">

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8995A5]">
            Simulating pose
          </p>

          <p className="mt-1 text-sm font-bold text-[#243B60]">
            {pose?.name || 'Mountain Pose'}
          </p>
        </div>

        <span className="rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
          {activePreset === 'calibrated'
            ? 'Reference preset'
            : activePreset === 'deviation'
              ? 'Deviation preset'
              : activePreset === 'custom'
                ? 'Custom angles'
                : 'Default preset'}
        </span>

      </div>

      {/* PRESET CONTROLS */}
      <div className="space-y-2">

        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8995A5]">
          Quick presets
        </p>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            onClick={snapToPerfect}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CFE4D8] bg-[#F3FAF6] px-3 py-2 text-xs font-semibold text-[#28866D] transition-colors hover:bg-[#E8F5ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C]"
          >
            <CheckCircle2 size={15} />
            Reference form
          </button>

          <button
            type="button"
            onClick={snapToDeviation}
            className="inline-flex items-center gap-2 rounded-lg border border-[#EADFCB] bg-[#FFFAF1] px-3 py-2 text-xs font-semibold text-[#B77930] transition-colors hover:bg-[#FFF3DF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C]"
          >
            <AlertTriangle size={15} />
            Form deviation
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#64748B] transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C]"
          >
            <RotateCcw size={14} />
            Reset
          </button>

        </div>

      </div>

      {/* SLIDERS */}
      <div className="space-y-3">

        <div className="flex items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3">

          <h4 className="text-xs font-bold text-[#243247]">
            Angle controls
          </h4>

          <span className="text-[11px] text-[#8995A5]">
            Adjust values manually
          </span>

        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

          <AngleSlider
            label="Knee flexion"
            description="Simulated knee bend"
            value={kneeAngle}
            min={40}
            max={180}
            minLabel="40° · Bent"
            maxLabel="180° · Straight"
            onChange={(value) =>
              handleManualChange(setKneeAngle, value)
            }
          />

          <AngleSlider
            label="Hip / torso hinge"
            description="Simulated hip angle"
            value={hipAngle}
            min={60}
            max={180}
            minLabel="60° · Folded"
            maxLabel="180° · Extended"
            onChange={(value) =>
              handleManualChange(setHipAngle, value)
            }
          />

          <AngleSlider
            label="Elbow / arm angle"
            description="Simulated arm bend"
            value={elbowAngle}
            min={40}
            max={180}
            minLabel="40° · Bent"
            maxLabel="180° · Extended"
            onChange={(value) =>
              handleManualChange(setElbowAngle, value)
            }
          />

        </div>

      </div>

      {/* INFORMATION FOOTER */}
      <div className="flex items-start gap-2.5 rounded-lg border border-[#DCE6F0] bg-[#F7FAFD] p-3.5">

        <Info
          size={16}
          className="mt-0.5 shrink-0 text-[#416B9C]"
        />

        <p className="text-[11px] leading-relaxed text-[#64748B]">
          The simulator generates synthetic pose landmarks and
          joint angles for testing. These measurements do not
          represent real human movement or medical guidance.
        </p>

      </div>

    </div>
  );
}

/* ==========================================
   SYNTHETIC MEDIAPIPE LANDMARK GENERATOR
========================================== */

function generateSyntheticPose(
  poseId,
  kneeAngle,
  hipAngle,
  elbowAngle,
  shoulderTilt,
  spineTilt
) {
  const points = [];

  for (let i = 0; i < 33; i++) {
    points.push({
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: 0.95
    });
  }

  // HEAD
  points[POSE_LANDMARKS.NOSE] = {
    x: 0.5,
    y: 0.22,
    z: 0,
    visibility: 0.95
  };

  // SHOULDERS
  const tiltRad = (shoulderTilt * Math.PI) / 180;

  points[POSE_LANDMARKS.LEFT_SHOULDER] = {
    x: 0.42,
    y: 0.32 - Math.sin(tiltRad) * 0.05,
    z: 0,
    visibility: 0.95
  };

  points[POSE_LANDMARKS.RIGHT_SHOULDER] = {
    x: 0.58,
    y: 0.32 + Math.sin(tiltRad) * 0.05,
    z: 0,
    visibility: 0.95
  };

  // HIPS
  points[POSE_LANDMARKS.LEFT_HIP] = {
    x: 0.44,
    y: 0.54,
    z: 0,
    visibility: 0.95
  };

  points[POSE_LANDMARKS.RIGHT_HIP] = {
    x: 0.56,
    y: 0.54,
    z: 0,
    visibility: 0.95
  };

  // ARMS AND LEGS
  if (poseId === 'warrior2') {
    points[POSE_LANDMARKS.LEFT_ELBOW] = {
      x: 0.28,
      y: 0.32,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_WRIST] = {
      x: 0.16,
      y: 0.32,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ELBOW] = {
      x: 0.72,
      y: 0.32,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_WRIST] = {
      x: 0.84,
      y: 0.32,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_KNEE] = {
      x: 0.34,
      y: 0.70,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_ANKLE] = {
      x: 0.34,
      y: 0.88,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_KNEE] = {
      x: 0.68,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ANKLE] = {
      x: 0.78,
      y: 0.88,
      z: 0,
      visibility: 0.95
    };

  } else if (poseId === 'tree') {
    points[POSE_LANDMARKS.LEFT_ELBOW] = {
      x: 0.40,
      y: 0.42,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ELBOW] = {
      x: 0.60,
      y: 0.42,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_WRIST] = {
      x: 0.49,
      y: 0.38,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_WRIST] = {
      x: 0.51,
      y: 0.38,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_KNEE] = {
      x: 0.46,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_ANKLE] = {
      x: 0.46,
      y: 0.90,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_KNEE] = {
      x: 0.64,
      y: 0.68,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ANKLE] = {
      x: 0.49,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

  } else if (poseId === 'chair') {
    points[POSE_LANDMARKS.LEFT_ELBOW] = {
      x: 0.40,
      y: 0.18,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ELBOW] = {
      x: 0.60,
      y: 0.18,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_WRIST] = {
      x: 0.38,
      y: 0.08,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_WRIST] = {
      x: 0.62,
      y: 0.08,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_KNEE] = {
      x: 0.46,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_KNEE] = {
      x: 0.54,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_ANKLE] = {
      x: 0.45,
      y: 0.88,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ANKLE] = {
      x: 0.55,
      y: 0.88,
      z: 0,
      visibility: 0.95
    };

  } else {
    // MOUNTAIN / DEFAULT
    points[POSE_LANDMARKS.LEFT_ELBOW] = {
      x: 0.38,
      y: 0.44,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ELBOW] = {
      x: 0.62,
      y: 0.44,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_WRIST] = {
      x: 0.36,
      y: 0.56,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_WRIST] = {
      x: 0.64,
      y: 0.56,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_KNEE] = {
      x: 0.45,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_KNEE] = {
      x: 0.55,
      y: 0.72,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.LEFT_ANKLE] = {
      x: 0.45,
      y: 0.90,
      z: 0,
      visibility: 0.95
    };

    points[POSE_LANDMARKS.RIGHT_ANKLE] = {
      x: 0.55,
      y: 0.90,
      z: 0,
      visibility: 0.95
    };
  }

  return points;
}
