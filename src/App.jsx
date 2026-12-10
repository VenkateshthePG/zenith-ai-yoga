
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate
} from 'react-router-dom';

// ==========================================
// AUTHENTICATION AND COMPONENTS
// ==========================================

import { AuthProvider, useAuth } from './hooks/useAuth';

import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import SafetyModal from './components/SafetyModal';

import './styles/zenith-theme.css';

// ==========================================
// PAGES
// ==========================================

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LiveTrainer from './pages/LiveTrainer';
import PoseLibrary from './pages/PoseLibrary';
import DietPlan from './pages/DietPlan';
import AccuracyHistory from './pages/AccuracyHistory';
import WorkoutHistory from './pages/WorkoutHistory';
import Settings from './pages/Settings';
import ModelPerformance from './pages/ModelPerformance';

// ==========================================
// AI AND POSE EVALUATION
// ==========================================

import { YOGA_POSES } from './data/poses';

import {
  extractJointAngles,
  evaluatePose
} from './utils/poseEvaluator';

import { useMediaPipePose } from './hooks/useMediaPipePose';

import {
  predictYogaPose,
  ML_SUPPORTED_POSES,
  DEFAULT_ML_MODEL,
  ML_MODELS,
  isSupportedModel
} from './utils/poseClassifier';

import { speechCoach } from './utils/speechSynthesizer';
import { soundEffects } from './utils/soundEffects';

// ==========================================
// FIREBASE
// ==========================================

import {
  saveAttempt,
  saveSession
} from './services/firebase';

// ==========================================
// ML CONFIGURATION
// ==========================================

const ML_INTERVAL_MS = 500;
const ML_RESULT_MAX_AGE_MS = 2000;

// ==========================================
// AUTHENTICATED APPLICATION
// ==========================================

function AuthenticatedAppLayout() {

  const { user } = useAuth();

  const userId = user?.uid;

  const navigate = useNavigate();

  // ==========================================
  // APPLICATION STATE
  // ==========================================

  const [activePoseId, setActivePoseId] =
    useState('mountain');

  const [mobileSidebarOpen, setMobileSidebarOpen] =
    useState(false);

  const [isSafetyModalOpen, setIsSafetyModalOpen] =
    useState(false);

  // ==========================================
  // AUDIO SETTINGS
  // ==========================================

  const [voiceEnabled, setVoiceEnabled] =
    useState(true);

  const [soundFxEnabled, setSoundFxEnabled] =
    useState(true);

  // ==========================================
  // SESSION METADATA
  // ==========================================

  const [sessionId, setSessionId] = useState(
    () => `sess_${Date.now()}`
  );

  const [sessionSeconds, setSessionSeconds] =
    useState(0);

  const sessionSecondsRef = useRef(0);

  const lastSessionTickRef = useRef(null);

  const [isSessionPaused, setIsSessionPaused] =
    useState(false);

  // Keep session statistics in refs so that
  // asynchronous Firebase writes cannot cause
  // stale session totals.

  const sessionPosesRef = useRef([
    'Mountain Pose'
  ]);

  const sessionAttemptsCountRef = useRef(0);

  const sessionScoresRef = useRef([]);

  const [savingSession, setSavingSession] =
    useState(false);

  const sessionSavingRef = useRef(false);

  const pendingAttemptWritesRef =
    useRef(new Set());

  const lastAccuracyDebugRef = useRef(0);

  const [attemptSaveError, setAttemptSaveError] =
    useState(null);

  const attemptSaveErrorRef = useRef(null);

  // ==========================================
  // POSE EVALUATION STATE
  // ==========================================

  const [evaluation, setEvaluation] =
    useState(null);

  const [isSimulating, setIsSimulating] =
    useState(false);

  // ==========================================
  // MACHINE LEARNING STATE
  // ==========================================

  const [selectedModel, setSelectedModel] = useState(() => {
    try {
      const saved = localStorage.getItem('zenith.mlModel');
      return isSupportedModel(saved) ? saved : DEFAULT_ML_MODEL;
    } catch {
      return DEFAULT_ML_MODEL;
    }
  });
  const selectedModelRef = useRef(selectedModel);

  const [mlPrediction, setMlPrediction] =
    useState(null);

  const mlPredictionRef = useRef(null);

  const mlRequestPendingRef = useRef(false);

  const mlLastRequestRef = useRef(0);

  const mlRequestVersionRef = useRef(0);

  // ==========================================
  // MEDIAPIPE VISION HOOK
  // ==========================================

  const {
    isModelReady,
    isLoading: isLoadingModel,
    loadingStep,
    cameraStatus,
    cameraError,
    fps,
    startCamera,
    stopCamera,
    registerLandmarkCallback
  } = useMediaPipePose();

  // ==========================================
  // CURRENT YOGA POSE
  // ==========================================

  const currentPose =
    YOGA_POSES.find(
      pose => pose.id === activePoseId
    ) || YOGA_POSES[0];

  // ==========================================
  // SESSION RUNNING STATUS
  // ==========================================

  const isSessionRunning =
    (
      cameraStatus === 'active' ||
      isSimulating
    ) &&
    !isSessionPaused &&
    !savingSession;

  // ==========================================
  // SESSION TIMER
  // ==========================================

  const flushSessionTimer = useCallback(() => {

    if (lastSessionTickRef.current === null) {
      return;
    }

    const now = Date.now();

    const elapsed = Math.max(
      0,
      (now - lastSessionTickRef.current) / 1000
    );

    sessionSecondsRef.current += elapsed;

    lastSessionTickRef.current = now;

    setSessionSeconds(
      sessionSecondsRef.current
    );

  }, []);

  useEffect(() => {

    if (
      !isSessionRunning ||
      sessionSavingRef.current
    ) {
      return;
    }

    lastSessionTickRef.current = Date.now();

    const interval = setInterval(() => {

      if (!sessionSavingRef.current) {
        flushSessionTimer();
      }

    }, 250);

    return () => {

      clearInterval(interval);

      flushSessionTimer();

      lastSessionTickRef.current = null;

    };

  }, [
    isSessionRunning,
    flushSessionTimer
  ]);

  // ==========================================
  // PAUSE AND RESUME
  // ==========================================

  const handleTogglePause = useCallback(() => {

    if (sessionSavingRef.current) {
      return;
    }

    setIsSessionPaused(
      previous => !previous
    );

  }, []);

  // ==========================================
  // AUDIO SYNCHRONIZATION
  // ==========================================

  useEffect(() => {

    speechCoach.setEnabled(
      voiceEnabled
    );

  }, [voiceEnabled]);

  useEffect(() => {

    soundEffects.setMuted(
      !soundFxEnabled
    );

  }, [soundFxEnabled]);

  // ==========================================
  // INVALIDATE OLD ML PREDICTIONS
  // ==========================================

  const resetMlPrediction = useCallback(() => {

    mlRequestVersionRef.current += 1;

    mlPredictionRef.current = null;

    mlLastRequestRef.current = 0;

    setMlPrediction(null);

  }, []);

  const handleSelectModel = useCallback((modelId) => {
    if (!isSupportedModel(modelId) ||
        modelId === selectedModelRef.current ||
        sessionSavingRef.current) return;

    selectedModelRef.current = modelId;
    resetMlPrediction();
    setEvaluation(null);
    setSelectedModel(modelId);
    try {
      localStorage.setItem('zenith.mlModel', modelId);
    } catch {
      // Selection still works if storage is unavailable.
    }
  }, [resetMlPrediction]);

  useEffect(() => {

    resetMlPrediction();

    setEvaluation(null);

  }, [
    activePoseId,
    isSessionPaused,
    cameraStatus,
    isSimulating,
    resetMlPrediction
  ]);

  // Invalidate requests when the layout unmounts.

  useEffect(() => {

    return () => {
      mlRequestVersionRef.current += 1;
    };

  }, []);

  // ==========================================
  // REQUEST ML POSE PREDICTION
  // ==========================================

  const requestMlPrediction = useCallback(
    async (landmarks, poseId) => {

      if (
        !ML_SUPPORTED_POSES.includes(poseId)
      ) {
        return;
      }

      if (sessionSavingRef.current) {
        return;
      }

      if (mlRequestPendingRef.current) {
        return;
      }

      const now = Date.now();

      if (
        now - mlLastRequestRef.current <
        ML_INTERVAL_MS
      ) {
        return;
      }

      mlLastRequestRef.current = now;

      mlRequestPendingRef.current = true;

      const version =
        mlRequestVersionRef.current;
      const modelId = selectedModelRef.current;

      try {

        const prediction =
          await predictYogaPose(
            landmarks,
            poseId,
            modelId
          );

        // Ignore outdated prediction responses.

        if (
          version !==
          mlRequestVersionRef.current
        ) {
          return;
        }

        const currentPrediction = {
          ...prediction,
          poseId,
          receivedAt: Date.now()
        };

        mlPredictionRef.current =
          currentPrediction;

        setMlPrediction(
          currentPrediction
        );

      } catch (error) {

        if (
          version !==
          mlRequestVersionRef.current
        ) {
          return;
        }

        console.error(
          'ML prediction failed:',
          error
        );

        mlPredictionRef.current = null;

        setMlPrediction(null);

      } finally {

        mlRequestPendingRef.current = false;

      }

    },
    []
  );

  // ==========================================
  // REAL-TIME LANDMARK CALLBACK
  // ==========================================

  const handleLandmarks = useCallback(
    (
      landmarks,
      _worldLandmarks,
      dimensions
    ) => {

      // Do not evaluate paused or saving sessions.

      if (
        isSessionPaused ||
        sessionSavingRef.current
      ) {

        setEvaluation(null);

        return;

      }

      // Validate MediaPipe landmarks.

      if (
        !Array.isArray(landmarks) ||
        landmarks.length !== 33
      ) {

        setEvaluation(null);

        if (mlPredictionRef.current) {
          resetMlPrediction();
        }

        return;

      }

      // Preserve skeleton visibility even
      // when a frame cannot be scored.

      const unscorable = (
        reason,
        partialAngles = {}
      ) => ({

        score: null,

        displayScore: null,

        isScorable: false,

        status: 'DETECTING',

        confidence: 0,

        confidenceLevel: 'low',

        feedback: [reason],

        primaryCorrection: reason,

        criteriaResults: [],

        angles: {
          ...partialAngles,
          rawLandmarks: landmarks
        }

      });

      // ======================================
      // VALIDATE CAMERA DIMENSIONS
      // ======================================

      const width = dimensions?.width;

      const height = dimensions?.height;

      if (
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
      ) {

        setEvaluation(
          unscorable(
            'Waiting for camera dimensions.'
          )
        );

        return;

      }

      // ======================================
      // EXTRACT JOINT ANGLES
      // ======================================

      let angles;

      try {

        angles = extractJointAngles(
          landmarks,
          width,
          height
        );

      } catch (error) {

        console.error(
          'Joint angle extraction failed:',
          error
        );

        setEvaluation(
          unscorable(
            'Joint angle calculation failed.'
          )
        );

        return;

      }

      if (!angles) {

        setEvaluation(
          unscorable(
            'Joint angles are unavailable.'
          )
        );

        return;

      }

      // ======================================
      // RULE-BASED POSE EVALUATION
      // ======================================

      let result;

      try {

        result = evaluatePose(
          activePoseId,
          angles
        );

      } catch (error) {

        console.error(
          'Pose evaluation failed:',
          error
        );

        setEvaluation(
          unscorable(
            'Pose evaluation failed.',
            angles
          )
        );

        return;

      }

      // ======================================
      // MACHINE LEARNING RECOGNITION
      // ======================================

      const mlSupported =
        ML_SUPPORTED_POSES.includes(
          activePoseId
        );

      // ML classification is used only for
      // supported poses and real camera input.

      if (
        mlSupported &&
        !isSimulating
      ) {

        void requestMlPrediction(
          landmarks,
          activePoseId
        );

      }

      const prediction =
        mlPredictionRef.current;

      const predictionFresh =
        prediction?.poseId === activePoseId &&
        prediction.model_id === selectedModelRef.current &&
        Date.now() - prediction.receivedAt <
          ML_RESULT_MAX_AGE_MS;

      const mlConfirmed =
        predictionFresh &&
        prediction.is_expected_pose === true &&
        prediction.status === 'recognized';

      // Unsupported poses and simulator
      // continue using rule-based evaluation.

      const mlAllowed =
        isSimulating ||
        !mlSupported ||
        mlConfirmed;

      // ======================================
      // VALIDATE ALIGNMENT SCORE
      // ======================================

      const isScorable =
        mlAllowed &&
        result?.isScorable === true &&
        typeof result?.score === 'number' &&
        Number.isFinite(result.score) &&
        result.score >= 0 &&
        result.score <= 100;

      // ======================================
      // MACHINE LEARNING FEEDBACK
      // ======================================

      let mlFeedback = null;

      if (
        !isSimulating &&
        mlSupported
      ) {

        if (!predictionFresh) {

          mlFeedback =
            'Checking your yoga pose...';

        } else if (
          prediction.status === 'wrong_pose'
        ) {

          mlFeedback =
            `Different pose detected: ` +
            `${prediction.predicted_pose}. ` +
            `Please perform ${activePoseId}.`;

        } else if (!mlConfirmed) {

          mlFeedback =
            'Pose recognition uncertain. ' +
            'Adjust your position.';

        }

      }

      // ======================================
      // UPDATE EVALUATION
      // ======================================

      setEvaluation({

        ...result,

        isScorable,

        score: isScorable
          ? result.score
          : null,

        displayScore: isScorable
          ? (
              result.displayScore ??
              Math.round(result.score)
            )
          : null,

        status: mlFeedback
          ? 'DETECTING'
          : result?.status,

        feedback: mlFeedback
          ? [mlFeedback]
          : result?.feedback,

        primaryCorrection:
          mlFeedback ||
          result?.primaryCorrection ||
          (
            isScorable
              ? 'Keep holding your pose.'
              : 'Keep your full body visible to the camera.'
          ),

        mlPrediction: predictionFresh
          ? prediction
          : null,

        angles: {
          ...angles,
          rawLandmarks: landmarks
        }

      });

      // ======================================
      // ACCURACY DEBUGGING
      // ======================================

      const now = Date.now();

      if (
        now - lastAccuracyDebugRef.current >=
        2000
      ) {

        lastAccuracyDebugRef.current = now;

        console.log(
          'YOGA ACCURACY DIAGNOSTIC:',
          {
            poseId: activePoseId,

            dimensions: {
              width,
              height
            },

            evaluatorScorable:
              result?.isScorable,

            finalScorable:
              isScorable,

            score:
              result?.score,

            confidence:
              result?.confidence,

            status:
              result?.status,

            primaryCorrection:
              result?.primaryCorrection,

            criteriaResults:
              result?.criteriaResults,

            mlSupported,

            mlConfirmed,

            mlPrediction:
              predictionFresh
                ? prediction
                : null
          }
        );

      }

    },
    [
      activePoseId,
      isSessionPaused,
      isSimulating,
      requestMlPrediction,
      resetMlPrediction
    ]
  );

  // ==========================================
  // REGISTER MEDIAPIPE CALLBACK
  // ==========================================

  useEffect(() => {

    registerLandmarkCallback(
      handleLandmarks
    );

    return () => {

      registerLandmarkCallback(null);

    };

  }, [
    registerLandmarkCallback,
    handleLandmarks
  ]);

  // ==========================================
  // SIMULATOR EVALUATION
  // ==========================================

  const handleSimulatedAngles = useCallback(
    simAngles => {

      if (
        isSessionPaused ||
        sessionSavingRef.current
      ) {

        setEvaluation(null);

        return;

      }

      if (!simAngles) {

        setEvaluation(null);

        return;

      }

      try {

        const evalResult = evaluatePose(
          activePoseId,
          simAngles
        );

        setEvaluation(evalResult);

      } catch (error) {

        console.error(
          'Simulator evaluation failed:',
          error
        );

        setEvaluation(null);

      }

    },
    [
      activePoseId,
      isSessionPaused
    ]
  );

  // ==========================================
  // SAVE COMPLETED YOGA ATTEMPT
  // ==========================================

  const handleAttemptCompleted = useCallback(
    record => {

      if (
        !userId ||
        sessionSavingRef.current
      ) {

        return Promise.resolve();

      }

      const write = Promise.resolve()
        .then(() =>

          saveAttempt({
            ...record,
            userId
          })

        )
        .then(() => {

          // Update the latest session totals.

          sessionAttemptsCountRef.current += 1;

          // Save valid alignment scores.

          if (
            typeof record.averageAccuracy ===
              'number' &&
            Number.isFinite(
              record.averageAccuracy
            )
          ) {

            sessionScoresRef.current.push(
              record.averageAccuracy
            );

          }

          // Track practiced poses.

          if (
            record.poseName &&
            !sessionPosesRef.current.includes(
              record.poseName
            )
          ) {

            sessionPosesRef.current.push(
              record.poseName
            );

          }

          // Clear a previous save error.

          attemptSaveErrorRef.current = null;

          setAttemptSaveError(null);

        })
        .catch(error => {

          console.error(
            'Could not save yoga attempt:',
            error
          );

          const message =
            'An attempt could not be saved. ' +
            'Check your connection.';

          attemptSaveErrorRef.current =
            message;

          setAttemptSaveError(message);

        });

      // Track pending Firebase writes.

      pendingAttemptWritesRef.current.add(
        write
      );

      write.finally(() => {

        pendingAttemptWritesRef.current.delete(
          write
        );

      });

      return write;

    },
    [userId]
  );

  // ==========================================
  // END AND SAVE SESSION
  // ==========================================

  const handleEndSessionAndSave = useCallback(
    async () => {

      if (
        !userId ||
        sessionSavingRef.current
      ) {
        return;
      }

      sessionSavingRef.current = true;

      // Finalize elapsed time before saving.

      flushSessionTimer();

      lastSessionTickRef.current = null;

      setSavingSession(true);

      resetMlPrediction();

      try {

        // Wait for all pending attempt writes.

        await Promise.allSettled([
          ...pendingAttemptWritesRef.current
        ]);

        if (attemptSaveErrorRef.current) {

          throw new Error(
            'Some attempts failed to save. ' +
            'Please check your connection.'
          );

        }

        // Read the latest scores after writes
        // have finished, avoiding stale state.

        const scores =
          sessionScoresRef.current;

        const avgScore =
          scores.length > 0
            ? Math.round(
                scores.reduce(
                  (sum, score) => sum + score,
                  0
                ) / scores.length
              )
            : null;

        // Prepare Firebase session document.

        const sessionPayload = {

          sessionId,

          userId,

          sessionDate:
            new Date().toISOString(),

          totalDuration: Math.max(
            0,
            Math.floor(
              sessionSecondsRef.current
            )
          ),

          posesPracticed: [
            ...sessionPosesRef.current
          ],

          numberOfAttempts:
            sessionAttemptsCountRef.current,

          averageSessionAccuracy:
            avgScore

        };

        // Save the session to Firestore.

        await saveSession(
          sessionPayload
        );

        // Stop camera and simulator.

        stopCamera();

        setIsSimulating(false);

        setEvaluation(null);

        resetMlPrediction();

        // ==================================
        // RESET SESSION
        // ==================================

        setSessionId(
          `sess_${Date.now()}`
        );

        lastSessionTickRef.current = null;

        sessionSecondsRef.current = 0;

        setSessionSeconds(0);

        setIsSessionPaused(false);

        sessionAttemptsCountRef.current = 0;

        sessionScoresRef.current = [];

        sessionPosesRef.current = [
          'Mountain Pose'
        ];

        attemptSaveErrorRef.current = null;

        setAttemptSaveError(null);

        lastAccuracyDebugRef.current = 0;

        // Open workout history.

        navigate('/history');

      } catch (error) {

        console.error(
          'Error saving session:',
          error
        );

        window.alert(
          error.message ||
          'Could not save the session. ' +
          'Check your connection and try again.'
        );

      } finally {

        sessionSavingRef.current = false;

        setSavingSession(false);

      }

    },
    [
      userId,
      sessionId,
      stopCamera,
      navigate,
      flushSessionTimer,
      resetMlPrediction
    ]
  );

  // ==========================================
  // CALORIE ESTIMATION
  // ==========================================

  const caloriesBurned =
    (sessionSeconds / 60) *
    (
      Number(
        currentPose?.caloriesPerMin
      ) || 0
    );

  // Whole seconds for UI display.

  const displaySessionSeconds =
    Math.floor(sessionSeconds);

  // ==========================================
  // APPLICATION LAYOUT
  // ==========================================

  return (

    <div className="zenith-app flex min-h-screen antialiased">

      {/* ======================================
          DESKTOP SIDEBAR
      ====================================== */}

      <div className="hidden lg:block">

        <Sidebar
          onNavigateMobile={() =>
            setMobileSidebarOpen(false)
          }
        />

      </div>

      {/* ======================================
          MOBILE SIDEBAR
      ====================================== */}

      {mobileSidebarOpen && (

        <div className="fixed inset-0 z-50 lg:hidden flex">

          {/* Background overlay */}

          <div
            className="fixed inset-0 bg-[#17263E]/40"
            onClick={() =>
              setMobileSidebarOpen(false)
            }
          />

          {/* Mobile sidebar panel */}

          <div className="relative z-10 flex h-full w-64 max-w-full flex-col bg-white shadow-xl">

            <Sidebar
              onNavigateMobile={() =>
                setMobileSidebarOpen(false)
              }
            />

          </div>

        </div>

      )}

      {/* ======================================
          MAIN CONTENT
      ====================================== */}

      <div className="flex-1 flex flex-col min-w-0">

        {/* Navbar */}

        <Navbar

          onToggleMobileSidebar={() =>
            setMobileSidebarOpen(
              previous => !previous
            )
          }

          isModelReady={isModelReady}

          fps={fps}

          voiceEnabled={voiceEnabled}

          onToggleVoice={() =>
            setVoiceEnabled(
              previous => !previous
            )
          }

          soundFxEnabled={soundFxEnabled}

          onToggleSoundFx={() =>
            setSoundFxEnabled(
              previous => !previous
            )
          }

          sessionSeconds={
            displaySessionSeconds
          }

          caloriesBurned={
            caloriesBurned
          }

          onOpenSafety={() =>
            setIsSafetyModalOpen(true)
          }

        />

        {/* ====================================
            APPLICATION ROUTES
        ==================================== */}

        <main className="zenith-main flex-1">

          <Routes>

            {/* Dashboard */}

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            {/* Live AI Trainer */}

            <Route
              path="/trainer"
              element={

                <LiveTrainer

                  activePoseId={
                    activePoseId
                  }

                  onSelectPose={
                    setActivePoseId
                  }

                  evaluation={
                    evaluation
                  }

                  mlPrediction={
                    mlPrediction?.model_id === selectedModel
                      ? mlPrediction
                      : null
                  }
                  selectedModel={selectedModel}
                  onSelectModel={handleSelectModel}
                  mlModels={ML_MODELS}

                  isModelReady={
                    isModelReady
                  }

                  isLoadingModel={
                    isLoadingModel
                  }

                  loadingStep={
                    loadingStep
                  }

                  cameraStatus={
                    cameraStatus
                  }

                  cameraError={
                    cameraError
                  }

                  onStartCamera={
                    startCamera
                  }

                  onStopCamera={
                    stopCamera
                  }

                  isSimulating={
                    isSimulating
                  }

                  onToggleSimulator={() =>
                    setIsSimulating(
                      previous => !previous
                    )
                  }

                  onSimulatedAnglesUpdate={
                    handleSimulatedAngles
                  }

                  userId={
                    userId
                  }

                  sessionId={
                    sessionId
                  }

                  onAttemptCompleted={
                    handleAttemptCompleted
                  }

                  onEndSessionAndSave={
                    handleEndSessionAndSave
                  }

                  sessionSeconds={
                    displaySessionSeconds
                  }

                  caloriesBurned={
                    caloriesBurned
                  }

                  isSessionPaused={
                    isSessionPaused
                  }

                  onTogglePause={
                    handleTogglePause
                  }

                  savingSession={
                    savingSession
                  }

                  attemptSaveError={
                    attemptSaveError
                  }

                />

              }
            />

            {/* Pose Library */}

            <Route
              path="/library"
              element={

                <PoseLibrary

                  onSelectPoseForPractice={
                    poseId => {

                      setActivePoseId(
                        poseId
                      );

                      navigate(
                        '/trainer'
                      );

                    }
                  }

                />

              }
            />

            {/* Diet Plan */}

            <Route
              path="/diet"
              element={<DietPlan />}
            />

            {/* Accuracy History */}

            <Route
              path="/accuracy"
              element={<AccuracyHistory />}
            />

            {/* Workout History */}

            <Route
              path="/history"
              element={<WorkoutHistory />}
            />

            {/* ==================================
                MODEL PERFORMANCE DASHBOARD
            ================================== */}

            <Route
              path="/model-performance"
              element={<ModelPerformance />}
            />

            {/* Settings */}

            <Route
              path="/settings"
              element={<Settings />}
            />

            {/* Default Redirect */}

            <Route
              path="*"
              element={
                <Navigate
                  to="/dashboard"
                  replace
                />
              }
            />

          </Routes>

        </main>

      </div>

      {/* ======================================
          SAFETY MODAL
      ====================================== */}

      <SafetyModal

        isOpen={
          isSafetyModalOpen
        }

        onClose={() =>
          setIsSafetyModalOpen(false)
        }

      />

    </div>

  );

}

// ==========================================
// ROOT APPLICATION
// ==========================================

export default function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          {/* Public login route */}

          <Route
            path="/login"
            element={<Login />}
          />

          {/* Protected application routes */}

          <Route
            path="/*"
            element={

              <ProtectedRoute>

                <AuthenticatedAppLayout />

              </ProtectedRoute>

            }
          />

        </Routes>

      </AuthProvider>

    </BrowserRouter>

  );

}
