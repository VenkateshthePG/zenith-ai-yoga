
import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';

import confetti from 'canvas-confetti';

import {
  Camera,
  CameraOff,
  RefreshCw,
  FlipHorizontal,
  CheckCircle2,
  AlertCircle,
  Play,
  Pause,
  RotateCcw,
  Square,
  Eye,
  SlidersHorizontal,
  Award,
  Clock3,
  Activity,
  Flame,
  Target,
  Info,
  Video,
  Settings2
} from 'lucide-react';

import { DEFAULT_ML_MODEL, ML_MODELS, ML_SUPPORTED_POSES, fetchAvailableModels, predictAllYogaModels } from '../utils/poseClassifier';

import { YOGA_POSES } from '../data/poses';

import {
  POSE_CONNECTIONS,
  POSE_LANDMARKS
} from '../utils/geometry';

import { soundEffects } from '../utils/soundEffects';
import { speechCoach } from '../utils/speechSynthesizer';

import { useAttemptTracker } from '../hooks/useAttemptTracker';
import { ATTEMPT_STATES } from '../services/attemptTracker';

import AngleInspector from '../components/AngleInspector';
import PostureFeedbackPanel from '../components/PostureFeedbackPanel';
import DemoPoseSimulator from '../components/DemoPoseSimulator';
import PoseSelector from '../components/PoseSelector';

/* ==========================================
   CONSTANTS
========================================== */

const MIN_VISIBILITY = 0.5;

const isFiniteNumber = value =>
  typeof value === 'number' &&
  Number.isFinite(value);

const formatSeconds = seconds => {
  const total = Math.max(
    0,
    Math.floor(Number(seconds) || 0)
  );

  const minutes = Math.floor(total / 60);
  const remaining = total % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remaining
  ).padStart(2, '0')}`;
};

const formatAccuracy = value =>
  isFiniteNumber(Number(value))
    ? `${Number(value).toFixed(1)}%`
    : '—';

/* ==========================================
   SMALL REUSABLE COMPONENTS
========================================== */

function StatCard({ icon: Icon, label, value, suffix }) {
  return (
    <div className="rounded-xl border border-[#E3E8EF] bg-white p-4">
      <div className="flex items-center gap-2 text-[#758296]">
        <Icon size={15} />
        <span className="text-xs font-medium">{label}</span>
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-[#243B60]">
        {value}
        {suffix && (
          <span className="ml-1 text-xs font-normal text-[#758296]">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function StudioTool({
  icon: Icon,
  label,
  active = false,
  onClick,
  disabled = false
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      title={label}
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'border-[#A8BCD4] bg-[#EDF2F8] text-[#243B60]'
          : 'border-[#E3E8EF] bg-white text-[#64748B] hover:bg-[#F5F7FA]'
      }`}
    >
      <Icon size={15} />
      <span>{label}</span>
    </button>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-xs text-[#758296]">
        {label}
      </span>

      <span className="text-right text-xs font-semibold text-[#243247]">
        {value}
      </span>
    </div>
  );
}

/* ==========================================
   MAIN LIVE TRAINER
========================================== */

export default function LiveTrainer({
  activePoseId,
  onSelectPose,
  evaluation,
  mlPrediction,
  selectedModel = DEFAULT_ML_MODEL,
  onSelectModel,
  mlModels = ML_MODELS,
  isModelReady,
  isLoadingModel,
  loadingStep,
  cameraStatus,
  cameraError,
  onStartCamera,
  onStopCamera,
  isSimulating,
  onToggleSimulator,
  onSimulatedAnglesUpdate,
  userId,
  sessionId,
  onAttemptCompleted,
  onEndSessionAndSave,
  sessionSeconds = 0,
  caloriesBurned = 0,
  isSessionPaused = false,
  onTogglePause,
  savingSession = false,
  attemptSaveError = null
}) {

  /* ==========================================
     POSE SELECTION
  ========================================== */

  const currentPose =
    YOGA_POSES.find(
      pose => pose.id === activePoseId
    ) || null;

  const poseIsValid = Boolean(currentPose);

  /* ==========================================
     REFS
  ========================================== */

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const lastSpokenCorrectionRef = useRef('');
  const lastSpeechTimeRef = useRef(0);

  const completedCallbackRef =
    useRef(onAttemptCompleted);

  /* ==========================================
     UI STATE
  ========================================== */

  const [isMirrored, setIsMirrored] =
    useState(true);

  const [showSkeleton, setShowSkeleton] =
    useState(true);

  const [showJointAngles, setShowJointAngles] =
    useState(true);

  const cameraActive =
    cameraStatus === 'active';

  const sourceActive =
    cameraActive || isSimulating;

  const trackingEnabled =
    sourceActive &&
    poseIsValid &&
    !isSessionPaused &&
    !savingSession;

  const [backendModels, setBackendModels] = useState([]);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [comparison, setComparison] = useState(null);
  const [comparisonError, setComparisonError] = useState('');
  const [comparing, setComparing] = useState(false);
  const comparisonRequest = useRef(null);
  const mlSupported = ML_SUPPORTED_POSES.includes(activePoseId);
  const livePrediction = trackingEnabled && cameraActive && !isSimulating && mlSupported &&
    mlPrediction?.model_id === selectedModel && mlPrediction?.poseId === activePoseId &&
    Date.now() - mlPrediction.receivedAt < 2000 ? mlPrediction : null;
  const selectedMetrics = backendModels.find(model => model.id === selectedModel);
  const comparisonAllowed = trackingEnabled && cameraActive && !isSimulating && mlSupported &&
    evaluation?.angles?.rawLandmarks?.length === 33 && backendStatus === 'online';

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    const refresh = async () => {
      if (busy || controller.signal.aborted) return;
      busy = true;
      try {
        const result = await fetchAvailableModels(controller.signal);
        if (!controller.signal.aborted) {
          setBackendModels(result.models || []);
          setBackendStatus(result.total_models === 7 ? 'online' : 'limited');
        }
      } catch {
        if (!controller.signal.aborted) setBackendStatus('offline');
      } finally { busy = false; }
    };
    void refresh();
    const timer = setInterval(refresh, 15000);
    return () => { clearInterval(timer); controller.abort(); };
  }, []);

  useEffect(() => {
    setComparison(null);
    setComparisonError('');
    setComparing(false);
    return () => {
      comparisonRequest.current?.abort();
      comparisonRequest.current = null;
    };
  }, [activePoseId, selectedModel, cameraActive, isSimulating, isSessionPaused, savingSession, sessionId]);

  const handleCompareModels = async () => {
    if (!comparisonAllowed || comparisonRequest.current) return;
    const controller = new AbortController();
    comparisonRequest.current = controller;
    setComparing(true);
    setComparison(null);
    setComparisonError('');
    try {
      const result = await predictAllYogaModels(evaluation.angles.rawLandmarks, activePoseId, controller.signal);
      if (!controller.signal.aborted) setComparison(result);
    } catch (error) {
      if (!controller.signal.aborted) setComparisonError(error.message || 'Comparison failed');
    } finally {
      if (comparisonRequest.current === controller) {
        comparisonRequest.current = null;
        setComparing(false);
      }
    }
  };

  /* ==========================================
     ACCURACY EVALUATION
  ========================================== */

  const validScore =
    trackingEnabled &&
    evaluation?.isScorable === true &&
    isFiniteNumber(evaluation?.score) &&
    evaluation.score >= 0 &&
    evaluation.score <= 100;

  const score = validScore
    ? evaluation.score
    : null;

  const scoreText = isSessionPaused
    ? 'Paused'
    : !poseIsValid
      ? 'Select pose'
      : !sourceActive
        ? 'Camera off'
        : !validScore
          ? 'Detecting...'
          : `${Math.round(score)}%`;

  const feedbackText = isSessionPaused
    ? 'Session paused'
    : !poseIsValid
      ? 'Please select a valid yoga pose'
      : !sourceActive
        ? 'Start the camera or simulator'
        : !validScore
          ? evaluation?.primaryCorrection || 'Keep your full body visible in the frame'
          : evaluation?.primaryCorrection ||
            'Pose detected. Maintain your alignment.';

  const scoreColor =
    score === null
      ? '#CBD5E1'
      : score >= 82
        ? '#5CD6AE'
        : score >= 65
          ? '#93C5FD'
          : '#F6C87A';

  /* ==========================================
     ATTEMPT TRACKER
  ========================================== */

  useEffect(() => {
    completedCallbackRef.current =
      onAttemptCompleted;
  }, [onAttemptCompleted]);

  const handleAttemptSaved = useCallback(record => {
    if (record.averageAccuracy >= 75) {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.6 },
        colors: [
          '#416B9C',
          '#28866D',
          '#B77930'
        ]
      });

      soundEffects.playSingingBowl();

      speechCoach.speak(
        `Attempt ${record.attemptNumber} completed. Average accuracy ${record.averageAccuracy} percent.`,
        { priority: true }
      );
    }

    completedCallbackRef.current?.(record);
  }, []);

  const {
    attemptState,
    activeDuration,
    attemptCount,
    lastAttempt,
    processFrame: processAttemptFrame,
    manualEndAttempt,
    resetAttempts
  } = useAttemptTracker({
    userId,
    sessionId,
    poseId: currentPose?.id ?? null,
    poseName: currentPose?.name ?? '',
    isPaused: isSessionPaused || savingSession,
    onAttemptSaved: handleAttemptSaved
  });

  /* ==========================================
     PROCESS LIVE EVALUATION
  ========================================== */

  useEffect(() => {
    if (!trackingEnabled || !evaluation) {
      return;
    }

    processAttemptFrame(evaluation);
  }, [
    trackingEnabled,
    evaluation,
    processAttemptFrame
  ]);

  /* ==========================================
     VOICE COACHING
  ========================================== */

  /* ==========================================
   PROCESS LIVE EVALUATION
   WITH MODEL-WISE TRACKING
========================================== */

useEffect(() => {

  if (!trackingEnabled || !evaluation) {
    return;
  }

  const evaluationMode = isSimulating
    ? 'simulator'
    : ML_SUPPORTED_POSES.includes(activePoseId)
      ? 'ml'
      : 'rule_based';

  processAttemptFrame({

    ...evaluation,

    evaluationMode,

    mlPrediction: isSimulating
      ? null
      : evaluation.mlPrediction ?? null

  });

}, [
  trackingEnabled,
  evaluation,
  processAttemptFrame,
  isSimulating,
  activePoseId
]);

  /* ==========================================
     CAMERA CANVAS DIMENSIONS
  ========================================== */

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const updateCanvasSize = () => {
      const width = video.videoWidth;
      const height = video.videoHeight;

      if (!width || !height) return;

      if (canvas.width !== width) {
        canvas.width = width;
      }

      if (canvas.height !== height) {
        canvas.height = height;
      }

      canvas.style.width = '100%';
      canvas.style.height = '100%';
    };

    video.addEventListener(
      'loadedmetadata',
      updateCanvasSize
    );

    video.addEventListener(
      'resize',
      updateCanvasSize
    );

    updateCanvasSize();

    return () => {
      video.removeEventListener(
        'loadedmetadata',
        updateCanvasSize
      );

      video.removeEventListener(
        'resize',
        updateCanvasSize
      );
    };
  }, []);

  /* ==========================================
     SKELETON RENDERING
  ========================================== */

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    if (
      !trackingEnabled ||
      !showSkeleton ||
      !cameraActive
    ) {
      return;
    }

    const landmarks =
      evaluation?.angles?.rawLandmarks;

    if (
      !Array.isArray(landmarks) ||
      landmarks.length < 33
    ) {
      return;
    }

    const strokeColor =
      score === null
        ? '#94A3B8'
        : score >= 82
          ? '#5CD6AE'
          : score >= 65
            ? '#93C5FD'
            : '#F6C87A';

    const visible = point =>
      point &&
      isFiniteNumber(point.x) &&
      isFiniteNumber(point.y) &&
      (point.visibility ?? 1) >=
        MIN_VISIBILITY;

    ctx.save();

    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;

    POSE_CONNECTIONS.forEach(
      ([startIndex, endIndex]) => {
        const start = landmarks[startIndex];
        const end = landmarks[endIndex];

        if (!visible(start) || !visible(end)) {
          return;
        }

        ctx.beginPath();

        ctx.moveTo(
          start.x * width,
          start.y * height
        );

        ctx.lineTo(
          end.x * width,
          end.y * height
        );

        ctx.stroke();
      }
    );

    landmarks.forEach(point => {
      if (!visible(point)) return;

      const x = point.x * width;
      const y = point.y * height;

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.fillStyle = strokeColor;
    });

    if (showJointAngles && evaluation?.angles) {
      const angles = evaluation.angles;

      const drawAngle = (
        landmarkIndex,
        angle
      ) => {
        if (!isFiniteNumber(angle)) return;

        const point = landmarks[landmarkIndex];

        if (!visible(point)) return;

        const x = point.x * width;
        const y = point.y * height;

        const label =
          `${Math.round(angle)}°`;

        ctx.save();

        ctx.font = 'bold 12px monospace';

        const labelWidth =
          ctx.measureText(label).width + 16;

        const boxX =
          x - labelWidth / 2;

        const boxY = y - 32;

        ctx.fillStyle =
          'rgba(15, 23, 42, 0.92)';

        ctx.fillRect(
          boxX,
          boxY,
          labelWidth,
          24
        );

        ctx.strokeStyle = strokeColor;

        ctx.strokeRect(
          boxX,
          boxY,
          labelWidth,
          24
        );

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillText(
          label,
          x,
          boxY + 12
        );

        ctx.restore();
      };

      drawAngle(
        POSE_LANDMARKS.LEFT_KNEE,
        angles.leftKnee
      );

      drawAngle(
        POSE_LANDMARKS.RIGHT_KNEE,
        angles.rightKnee
      );

      drawAngle(
        POSE_LANDMARKS.LEFT_ELBOW,
        angles.leftElbow
      );

      drawAngle(
        POSE_LANDMARKS.RIGHT_ELBOW,
        angles.rightElbow
      );
    }

    ctx.restore();
  }, [
    evaluation,
    trackingEnabled,
    cameraActive,
    showSkeleton,
    showJointAngles,
    score
  ]);

  /* ==========================================
     ACTION HANDLERS
  ========================================== */

  const handleStartCamera = () => {
    if (
      !isModelReady ||
      savingSession ||
      typeof onStartCamera !== 'function'
    ) {
      return;
    }

    onStartCamera(videoRef.current);
  };

  const handleSelectPose = id => {
    if (savingSession) return;

    const selectedPose =
      YOGA_POSES.find(pose => pose.id === id);

    if (!selectedPose) return;

    onSelectPose?.(id);

    lastSpokenCorrectionRef.current = '';
    lastSpeechTimeRef.current = 0;

    if (!isSessionPaused) {
      speechCoach.speak(
        `Now practicing ${selectedPose.name}.`
      );
    }
  };

  const handleFinishAttempt = () => {
    if (
      !trackingEnabled ||
      attemptState !== ATTEMPT_STATES.ACTIVE
    ) {
      return;
    }

    manualEndAttempt();
  };

  const handleEndSession = () => {
    if (savingSession) return;

    onEndSessionAndSave?.();
  };

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}
      <header className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <p className="zenith-eyebrow mb-2">
            LIVE PRACTICE
          </p>

          <h1 className="zenith-page-title">
            AI yoga trainer
          </h1>

          <p className="zenith-page-subtitle">
            Practice with live posture feedback and guided pose tracking.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2">

          <span
            className={`h-2 w-2 rounded-full ${
              isLoadingModel
                ? 'bg-[#B77930]'
                : isModelReady
                  ? 'bg-[#28866D]'
                  : 'bg-[#98A3B3]'
            }`}
          />

          <span className="text-xs font-medium text-[#52647D]">
            {isLoadingModel
              ? 'Initializing AI'
              : isModelReady
                ? 'AI model ready'
                : 'AI model offline'}
          </span>

        </div>
      </header>

      {/* POSE SELECTOR */}
<div className="rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">
  <PoseSelector
    activePoseId={activePoseId}
    onSelectPose={handleSelectPose}
  />
</div>

      {/* INVALID POSE */}
      {!poseIsValid && (
        <div className="flex items-start gap-3 rounded-lg border border-[#EEDDBF] bg-[#FFFAF1] p-4 text-sm text-[#996B2C]">
          <AlertCircle
            size={18}
            className="shrink-0"
          />

          <p>
            The selected yoga pose was not found.
            Please choose a pose from the selector.
          </p>
        </div>
      )}

      {/* DEMO SIMULATOR */}
      {isSimulating && poseIsValid && (
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-4">
          <DemoPoseSimulator
            pose={currentPose}
            onSimulatedAnglesUpdate={
              isSessionPaused || savingSession
                ? () => {}
                : onSimulatedAnglesUpdate
            }
            onClose={onToggleSimulator}
          />
        </div>
      )}

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">

        {/* MAIN STUDIO COLUMN */}
        <div className="min-w-0 space-y-5 xl:col-span-8">

          {/* CAMERA CARD */}
          <section className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] px-4 py-3 sm:px-5">

              <div className="flex items-center gap-2">
                <Video
                  size={17}
                  className="text-[#416B9C]"
                />

                <h2 className="text-sm font-bold text-[#17263E]">
                  Practice studio
                </h2>
              </div>

              <span className="inline-flex items-center gap-2 text-xs text-[#758296]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    cameraActive
                      ? 'bg-[#28866D]'
                      : 'bg-[#AAB4C2]'
                  }`}
                />

                {cameraActive
                  ? 'Camera active'
                  : isSimulating
                    ? 'Simulator active'
                    : 'Camera inactive'}
              </span>

            </div>

            {/* CAMERA VIEWPORT */}
            <div className="relative aspect-video min-h-[300px] w-full overflow-hidden bg-[#101B2D]">

              {/* VIDEO */}
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`absolute inset-0 h-full w-full object-cover ${
                  isMirrored
                    ? 'scale-x-[-1]'
                    : ''
                } ${
                  cameraActive
                    ? 'block'
                    : 'hidden'
                }`}
              />

              {/* SKELETON CANVAS */}
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                  isMirrored
                    ? 'scale-x-[-1]'
                    : ''
                } ${
                  cameraActive && showSkeleton
                    ? 'block'
                    : 'hidden'
                }`}
              />

              {/* CAMERA START SCREEN */}
              {cameraStatus === 'idle' &&
                !isSimulating && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#101B2D] p-6 text-center">

                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#31435E] bg-[#1B2C45]">
                      <Camera
                        size={29}
                        className="text-[#B6CAE3]"
                      />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">
                        Ready to begin?
                      </h3>

                      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#A7B6C9]">
                        Position your camera so your full
                        body is visible, then start detection.
                      </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2">

                      <button
                        type="button"
                        onClick={handleStartCamera}
                        disabled={
                          !isModelReady ||
                          savingSession
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-[#EAF1FA] px-4 py-2.5 text-xs font-bold text-[#243B60] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Camera size={15} />

                        {isModelReady
                          ? 'Start camera'
                          : 'Loading AI model...'}
                      </button>

                      <button
                        type="button"
                        onClick={onToggleSimulator}
                        disabled={savingSession}
                        className="rounded-lg border border-[#43536A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#243B60] disabled:opacity-40"
                      >
                        Open simulator
                      </button>

                    </div>

                  </div>
                )}

              {/* CAMERA ERROR */}
              {(cameraStatus === 'error' ||
                cameraStatus === 'denied') && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#101B2D] p-6 text-center">

                  <AlertCircle
                    size={32}
                    className="text-[#F0A6AB]"
                  />

                  <h3 className="text-base font-bold text-white">
                    Camera unavailable
                  </h3>

                  <p className="max-w-sm text-sm text-[#BAC6D5]">
                    {cameraError ||
                      'Please allow camera access and try again.'}
                  </p>

                  <div className="mt-2 flex flex-wrap justify-center gap-2">

                    <button
                      type="button"
                      onClick={handleStartCamera}
                      disabled={
                        !isModelReady ||
                        savingSession
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#243B60] disabled:opacity-40"
                    >
                      <RefreshCw size={14} />
                      Retry camera
                    </button>

                    <button
                      type="button"
                      onClick={onToggleSimulator}
                      disabled={savingSession}
                      className="rounded-lg border border-[#43536A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Use simulator
                    </button>

                  </div>

                </div>
              )}

              {/* MODEL LOADING */}
              {isLoadingModel && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#101B2D]/95 p-6 text-center">

                  <RefreshCw
                    size={30}
                    className="animate-spin text-[#B6CAE3]"
                  />

                  <p className="text-sm font-medium text-white">
                    {loadingStep ||
                      'Loading pose detection model...'}
                  </p>

                </div>
              )}

              {/* LIVE FEEDBACK OVERLAY */}
              {sourceActive && (
                <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2 sm:left-4 sm:right-4 sm:top-4">

                  <div className="max-w-[65%] rounded-lg border border-white/10 bg-[#17263E]/90 px-3 py-2.5">

                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A7B6C9]">
                      Posture feedback
                    </p>

                    <p className="mt-1 text-xs font-medium leading-relaxed text-white">
                      {feedbackText}
                    </p>

                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#17263E]/90 px-3 py-2.5 text-right">

                    <p className="text-[10px] uppercase tracking-wider text-[#A7B6C9]">
                      Accuracy
                    </p>

                    <p
                      className="mt-1 text-xl font-bold"
                      style={{ color: scoreColor }}
                    >
                      {scoreText}
                    </p>

                    <p className="mt-1 text-[10px] text-[#A7B6C9]">
                      {isSessionPaused
                        ? 'Paused'
                        : attemptState ===
                            ATTEMPT_STATES.ACTIVE
                          ? `Holding ${activeDuration}s`
                          : attemptState}
                    </p>

                  </div>

                </div>
              )}

              {/* PAUSE OVERLAY */}
              {isSessionPaused && sourceActive && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#101B2D]/50">

                  <div className="rounded-xl border border-[#65758B] bg-[#17263E]/95 px-6 py-5 text-center">

                    <Pause
                      size={24}
                      className="mx-auto mb-2 text-[#F6C87A]"
                    />

                    <p className="text-sm font-bold text-white">
                      Session paused
                    </p>

                    <p className="mt-1 text-xs text-[#B7C4D4]">
                      Tracking is temporarily stopped
                    </p>

                  </div>

                </div>
              )}

            </div>

            {/* CAMERA TOOLBAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] bg-[#FAFBFD] p-3 sm:px-4">

              <div className="flex flex-wrap gap-2">

                {cameraActive ? (
                  <button
                    type="button"
                    onClick={onStopCamera}
                    disabled={savingSession}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#EBCDD0] bg-white px-3 py-2 text-xs font-semibold text-[#B74750] hover:bg-[#FFF4F4] disabled:opacity-40"
                  >
                    <CameraOff size={15} />
                    Stop camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartCamera}
                    disabled={
                      !isModelReady ||
                      savingSession
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#B8C9DD] bg-white px-3 py-2 text-xs font-semibold text-[#243B60] hover:bg-[#EDF2F8] disabled:opacity-40"
                  >
                    <Camera size={15} />
                    Start camera
                  </button>
                )}

                <StudioTool
                  icon={FlipHorizontal}
                  label="Mirror"
                  active={isMirrored}
                  onClick={() =>
                    setIsMirrored(value => !value)
                  }
                />

                <StudioTool
                  icon={Eye}
                  label="Skeleton"
                  active={showSkeleton}
                  onClick={() =>
                    setShowSkeleton(value => !value)
                  }
                />

                <StudioTool
                  icon={Settings2}
                  label="Angles"
                  active={showJointAngles}
                  onClick={() =>
                    setShowJointAngles(value => !value)
                  }
                />

              </div>

              <StudioTool
                icon={SlidersHorizontal}
                label={
                  isSimulating
                    ? 'Hide simulator'
                    : 'Simulator'
                }
                active={isSimulating}
                onClick={onToggleSimulator}
                disabled={savingSession}
              />

            </div>

          </section>

          {/* SESSION STATISTICS */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">

            <StatCard
              icon={Clock3}
              label="Session time"
              value={formatSeconds(sessionSeconds)}
            />

            <StatCard
              icon={Activity}
              label="Attempts"
              value={attemptCount}
            />

            <StatCard
              icon={Target}
              label="Active hold"
              value={activeDuration}
              suffix="sec"
            />

            <StatCard
              icon={Flame}
              label="Estimated calories"
              value={
                isFiniteNumber(caloriesBurned)
                  ? Math.round(caloriesBurned)
                  : 0
              }
              suffix="kcal"
            />

          </section>

          {/* SESSION CONTROLS */}
          <section className="rounded-xl border border-[#E3E8EF] bg-white p-5">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-sm font-bold text-[#17263E]">
                  Session controls
                </h2>

                <p className="mt-1 text-xs text-[#758296]">
                  Manage your current practice.
                </p>
              </div>

              <span
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                  isSessionPaused
                    ? 'bg-[#FFF5E8] text-[#B77930]'
                    : 'bg-[#EDF7F2] text-[#28866D]'
                }`}
              >
                {isSessionPaused
                  ? 'Paused'
                  : 'Active practice'}
              </span>

            </div>

            <div className="flex flex-wrap gap-2">

              <button
                type="button"
                onClick={onTogglePause}
                disabled={
                  savingSession ||
                  typeof onTogglePause !== 'function'
                }
                className="inline-flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-4 py-2.5 text-xs font-semibold text-[#243B60] hover:bg-[#F5F7FA] disabled:opacity-40"
              >
                {isSessionPaused ? (
                  <Play size={15} />
                ) : (
                  <Pause size={15} />
                )}

                {isSessionPaused
                  ? 'Resume session'
                  : 'Pause session'}
              </button>

              <button
                type="button"
                onClick={handleFinishAttempt}
                disabled={
                  !trackingEnabled ||
                  attemptState !==
                    ATTEMPT_STATES.ACTIVE
                }
                className="inline-flex items-center gap-2 rounded-lg border border-[#B8C9DD] bg-[#EDF2F8] px-4 py-2.5 text-xs font-semibold text-[#243B60] hover:bg-[#E2EBF5] disabled:opacity-40"
              >
                <Square size={15} />
                Finish attempt
              </button>

              <button
                type="button"
                onClick={handleEndSession}
                disabled={savingSession}
                className="inline-flex items-center gap-2 rounded-lg bg-[#243B60] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#17263E] disabled:opacity-40"
              >
                <CheckCircle2 size={15} />

                {savingSession
                  ? 'Saving session...'
                  : 'End & save session'}
              </button>

              <button
                type="button"
                onClick={resetAttempts}
                disabled={savingSession}
                title="Reset attempts"
                aria-label="Reset attempts"
                className="inline-flex items-center justify-center rounded-lg border border-[#E3E8EF] p-2.5 text-[#758296] hover:bg-[#F5F7FA] disabled:opacity-40"
              >
                <RotateCcw size={15} />
              </button>

            </div>

          </section>

          {/* SAVE ERROR */}
          {attemptSaveError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-4 text-sm text-[#B74750]"
            >
              <AlertCircle
                size={17}
                className="shrink-0"
              />

              <span>{attemptSaveError}</span>
            </div>
          )}

         {/* ANGLE INSPECTOR */}
<div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">
  <AngleInspector
    angles={sourceActive ? evaluation?.angles : null}
  />
</div>

        </div>

        {/* RIGHT COLUMN */}
        <aside className="min-w-0 space-y-5 xl:col-span-4">

          {/* AI RECOGNITION ENGINE */}
          <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#17263E]">AI Recognition Engine</h2>
              <span className="text-xs text-[#64748B]">Backend: {backendStatus}</span>
            </div>
            <label className="block text-xs font-medium text-[#52647D]">
              Active model
              <select className="mt-2 w-full rounded-lg border border-[#E3E8EF] bg-white p-2 text-sm text-[#243B60]" value={selectedModel}
                disabled={savingSession || !onSelectModel || attemptState === ATTEMPT_STATES.ACTIVE || attemptState === ATTEMPT_STATES.CANDIDATE}
                onChange={event => onSelectModel?.(event.target.value)}>
                {mlModels.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}
              </select>
            </label>
            <div className="divide-y divide-[#EEF1F5]">
              <DetailRow label="Model test accuracy" value={selectedMetrics?.accuracy != null ? `${selectedMetrics.accuracy.toFixed(2)}%` : '—'} />
              <DetailRow label="Live confidence" value={livePrediction ? `${(livePrediction.confidence * 100).toFixed(2)}%` : '—'} />
              <DetailRow label="Detected pose" value={livePrediction?.predicted_pose?.replaceAll('_', ' ') || '—'} />
              <DetailRow label="Inference time" value={livePrediction ? `${livePrediction.inference_time_ms.toFixed(2)} ms` : '—'} />
              <DetailRow label="Recognition" value={livePrediction?.status?.replaceAll('_', ' ') || (isSimulating ? 'Simulator — rule based' : !mlSupported ? 'Rule based' : !cameraActive ? 'Camera off' : isSessionPaused ? 'Paused' : 'Waiting')} />
            </div>
            <p className="text-xs text-[#758296]">Test accuracy, prediction confidence and posture alignment are separate metrics. Finish an active hold before switching models.</p>
            <button type="button" onClick={handleCompareModels} disabled={!comparisonAllowed || comparing} className="w-full rounded-lg border border-[#B8C9DD] bg-[#EDF2F8] px-3 py-2 text-xs font-semibold text-[#243B60] disabled:opacity-40">
              {comparing ? 'Comparing…' : 'Compare all seven models'}
            </button>
            <p className="text-xs text-[#758296]">Comparison uses a single camera frame. Select a supported pose and start the camera.</p>
            {comparisonError && <p role="alert" className="text-xs text-[#B74750]">{comparisonError}</p>}
            {comparison && <div className="space-y-2 border-t border-[#E3E8EF] pt-3">
              <DetailRow label="Model agreement" value={`${comparison.model_agreement}%`} />
              <DetailRow label="Majority pose" value={comparison.majority_prediction || 'No majority'} />
              <DetailRow label="Successful models" value={`${comparison.successful_predictions}/${comparison.total_models}`} />
              {comparison.predictions.map(result => <div key={result.model_id} className="rounded-lg border border-[#E3E8EF] p-2 text-xs">
                <div className="font-semibold text-[#243B60]">{result.model_name}</div>
                <div className="mt-1 text-[#64748B]">{result.predicted_pose} · {(result.confidence * 100).toFixed(2)}% confidence · {result.status}</div>
                <div className="text-[#64748B]">{result.inference_time_ms.toFixed(2)} ms</div>
              </div>)}
              {comparison.errors?.map(error => <p key={error.model_id} className="text-xs text-[#B74750]">{error.model_id}: {error.detail}</p>)}
            </div>}
          </section>

          {/* POSTURE FEEDBACK */}
          <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">

            <div className="mb-4 flex items-center gap-2">
              <Activity
                size={17}
                className="text-[#416B9C]"
              />

              <h2 className="text-sm font-bold text-[#17263E]">
                Posture analysis
              </h2>
            </div>

            <PostureFeedbackPanel
              pose={currentPose}
              evaluation={
                trackingEnabled
                  ? evaluation
                  : null
              }
            />

          </div>

          {/* LATEST ATTEMPT */}
          {lastAttempt && (
            <section className="rounded-xl border border-[#E3E8EF] bg-white p-5">

              <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-4">

                <Award
                  size={18}
                  className="text-[#28866D]"
                />

                <h2 className="text-sm font-bold text-[#17263E]">
                  Latest recorded attempt
                </h2>

              </div>

              <div className="mt-2 divide-y divide-[#EEF1F5]">

                <DetailRow
                  label="Pose"
                  value={lastAttempt.poseName}
                />

                <DetailRow
                  label="Attempt"
                  value={`#${lastAttempt.attemptNumber}`}
                />

                <DetailRow
                  label="Hold duration"
                  value={`${Number(
                    lastAttempt.holdDuration || 0
                  ).toFixed(1)}s`}
                />

                <DetailRow
                  label="Average accuracy"
                  value={formatAccuracy(
                    lastAttempt.averageAccuracy
                  )}
                />

                <DetailRow
                  label="Peak accuracy"
                  value={formatAccuracy(
                    lastAttempt.maxAccuracy
                  )}
                />

              </div>

            </section>
          )}

          {/* DETECTION GUIDANCE */}
          <section className="rounded-xl border border-[#E3E8EF] bg-white p-5">

            <div className="flex items-center gap-2">

              <Info
                size={17}
                className="text-[#416B9C]"
              />

              <h2 className="text-sm font-bold text-[#17263E]">
                Better detection
              </h2>

            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#758296]">
              A few adjustments can help the model detect your posture more reliably.
            </p>

            <ul className="mt-4 space-y-3">

              {[
                'Keep your entire body inside the camera frame.',
                'Use bright, even lighting.',
                'Avoid covering your knees, elbows, and hips.',
                'Position the camera so important joints remain visible.',
                'Wait for stable landmark detection before evaluating accuracy.'
              ].map((tip, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5"
                >
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-[#28866D]"
                  />

                  <span className="text-xs leading-relaxed text-[#64748B]">
                    {tip}
                  </span>
                </li>
              ))}

            </ul>

          </section>

        </aside>

      </div>

      <p className="text-xs leading-relaxed text-[#8995A5]">
        Zenith provides automated posture feedback for general
        practice guidance. Scores are estimates and do not
        replace instruction from a qualified yoga professional.
      </p>

    </div>
  );
}
