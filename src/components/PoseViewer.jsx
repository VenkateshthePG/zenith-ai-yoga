import React, { useRef, useEffect, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { 
  Camera, 
  CameraOff, 
  RefreshCw, 
  FlipHorizontal, 
  CheckCircle2, 
  AlertCircle, 
  Flame, 
  Play, 
  Pause, 
  Eye, 
  Sliders,
  Sparkles,
  Award
} from 'lucide-react';
import { POSE_CONNECTIONS, POSE_LANDMARKS } from '../utils/geometry';
import { soundEffects } from '../utils/soundEffects';
import { speechCoach } from '../utils/speechSynthesizer';

export default function PoseViewer({
  pose,
  evaluation,
  onNewFrameLandmarks,
  isModelReady,
  isLoadingModel,
  loadingStep,
  modelError,
  cameraStatus,
  cameraError,
  onStartCamera,
  onStopCamera,
  onPoseCompleted,
  isSimulating,
  onToggleSimulator
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Display toggles
  const [isMirrored, setIsMirrored] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showJointAngles, setShowJointAngles] = useState(true);

  // Hold timer states
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [hasCompletedThisSession, setHasCompletedThisSession] = useState(false);
  const holdIntervalRef = useRef(null);
  const targetHoldTime = pose?.targetHoldTime || 20;

  // Track hold progress when evaluation is good
  const score = evaluation?.score || 0;
  const isAligned = score >= 78;

  // Manage hold countdown interval
  useEffect(() => {
    if (isAligned && !hasCompletedThisSession) {
      if (!isHolding) {
        setIsHolding(true);
        soundEffects.playChimeGood();
      }

      if (!holdIntervalRef.current) {
        holdIntervalRef.current = setInterval(() => {
          setHoldSeconds((prev) => {
            const next = prev + 1;
            soundEffects.playTick();

            if (next >= targetHoldTime) {
              // Milestone reached!
              triggerCompletion();
              return targetHoldTime;
            }
            return next;
          });
        }, 1000);
      }
    } else {
      // If posture broke before completion, pause/reset after grace period
      if (holdIntervalRef.current) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
      setIsHolding(false);
    }

    return () => {
      if (holdIntervalRef.current) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
    };
  }, [isAligned, hasCompletedThisSession, targetHoldTime]);

  // Reset hold when pose changes
  useEffect(() => {
    setHoldSeconds(0);
    setIsHolding(false);
    setHasCompletedThisSession(false);
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, [pose?.id]);

  const triggerCompletion = useCallback(() => {
    setHasCompletedThisSession(true);
    setIsHolding(false);
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }

    // Fire fireworks celebration!
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#10B981', '#06B6D4', '#F59E0B', '#FFFFFF']
    });

    soundEffects.playSingingBowl();
    speechCoach.speak(`Splendid hold! You completed ${pose.name}. Take a mindful breath.`, { priority: true });

    if (onPoseCompleted) {
      onPoseCompleted({
        poseId: pose.id,
        poseName: pose.name,
        holdSeconds: targetHoldTime,
        score
      });
    }
  }, [pose, targetHoldTime, score, onPoseCompleted]);

  // Voice feedback throttle
  useEffect(() => {
    if (evaluation?.feedback && evaluation.feedback.length > 0) {
      const topCue = evaluation.feedback[0];
      if (score >= 85) {
        // Occasionally praise good hold
        speechCoach.speak(topCue);
      } else if (score < 75 && isHolding === false) {
        // Give correction
        speechCoach.speak(topCue);
      }
    }
  }, [evaluation?.feedback, score, isHolding]);

  // Render Skeleton Canvas Overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const landmarks = evaluation?.angles?.rawLandmarks;
    if (!landmarks || landmarks.length === 0 || !showSkeleton) return;

    // Pick glowing skeleton color based on score
    let strokeColor = '#10B981'; // Emerald
    let glowColor = 'rgba(16, 185, 129, 0.8)';
    if (score < 65) {
      strokeColor = '#F43F5E'; // Rose
      glowColor = 'rgba(244, 63, 94, 0.8)';
    } else if (score < 80) {
      strokeColor = '#06B6D4'; // Cyan
      glowColor = 'rgba(6, 182, 212, 0.8)';
    }

    ctx.save();

    // Draw Skeleton Lines
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 14;
    ctx.shadowColor = glowColor;
    ctx.strokeStyle = strokeColor;

    POSE_CONNECTIONS.forEach(([startIdx, endIdx]) => {
      const pt1 = landmarks[startIdx];
      const pt2 = landmarks[endIdx];

      if (pt1 && pt2 && (pt1.visibility ?? 1) > 0.4 && (pt2.visibility ?? 1) > 0.4) {
        ctx.beginPath();
        ctx.moveTo(pt1.x * width, pt1.y * height);
        ctx.lineTo(pt2.x * width, pt2.y * height);
        ctx.stroke();
      }
    });

    // Draw Joint Nodes
    landmarks.forEach((pt, idx) => {
      if ((pt.visibility ?? 1) > 0.4) {
        const cx = pt.x * width;
        const cy = pt.y * height;

        // Outer glow circle
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
        ctx.fillStyle = strokeColor;
        ctx.fill();

        // Inner bright core
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, 2 * Math.PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    });

    // Draw Joint Angle HUD Callouts if enabled
    if (showJointAngles && evaluation?.angles) {
      const { leftKnee, rightKnee, leftElbow, rightElbow } = evaluation.angles;

      const drawAngleBadge = (landmarkIdx, angleDeg, label) => {
        const pt = landmarks[landmarkIdx];
        if (!pt || (pt.visibility ?? 1) < 0.4) return;

        const x = pt.x * width;
        const y = pt.y * height;

        ctx.save();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;

        const text = `${angleDeg}°`;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        const textWidth = ctx.measureText(text).width;
        const padX = 6;
        const boxW = textWidth + padX * 2;
        const boxH = 20;

        ctx.beginPath();
        ctx.roundRect(x - boxW / 2, y - 28, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - 18);
        ctx.restore();
      };

      drawAngleBadge(POSE_LANDMARKS.LEFT_KNEE, leftKnee, 'L Knee');
      drawAngleBadge(POSE_LANDMARKS.RIGHT_KNEE, rightKnee, 'R Knee');
      drawAngleBadge(POSE_LANDMARKS.LEFT_ELBOW, leftElbow, 'L Elbow');
      drawAngleBadge(POSE_LANDMARKS.RIGHT_ELBOW, rightElbow, 'R Elbow');
    }

    ctx.restore();
  }, [evaluation, showSkeleton, showJointAngles, score]);

  // Keep canvas resolution synced to container
  useEffect(() => {
    const handleResize = () => {
      if (videoRef.current && canvasRef.current) {
        canvasRef.current.width = videoRef.current.videoWidth || 1280;
        canvasRef.current.height = videoRef.current.videoHeight || 720;
      }
    };

    const video = videoRef.current;
    if (video) {
      video.addEventListener('loadedmetadata', handleResize);
    }
    return () => {
      if (video) {
        video.removeEventListener('loadedmetadata', handleResize);
      }
    };
  }, []);

  const holdPercentage = Math.min(100, (holdSeconds / targetHoldTime) * 100);
  const ringCircumference = 2 * Math.PI * 40;
  const strokeDashoffset = ringCircumference - (holdPercentage / 100) * ringCircumference;

  return (
    <div className="relative w-full rounded-3xl overflow-hidden glass-panel-elevated border border-slate-800 shadow-2xl bg-slate-950 flex flex-col">
      {/* Viewport Container */}
      <div className="relative w-full aspect-video sm:min-h-[440px] md:min-h-[500px] flex items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 overflow-hidden">
        
        {/* Webcam Video Element */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-cover transition-transform duration-300 ${
            isMirrored ? 'scale-x-[-1]' : ''
          } ${cameraStatus !== 'active' ? 'hidden' : 'block'}`}
        />

        {/* Real-time HTML5 Canvas Skeleton Overlay */}
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
            isMirrored ? 'scale-x-[-1]' : ''
          } ${cameraStatus !== 'active' && !isSimulating ? 'hidden' : 'block'}`}
        />

        {/* Inactive Camera / Ready State Placeholder */}
        {cameraStatus === 'idle' && !isSimulating && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-950/40">
              <Camera className="w-10 h-10 animate-pulse-subtle" />
            </div>

            <div className="max-w-md space-y-1.5">
              <h3 className="text-xl font-bold text-white">Ready to Begin Your Practice?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect your webcam for instant joint tracking. All image analysis runs purely on your device for complete privacy.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onStartCamera(videoRef.current)}
                disabled={!isModelReady}
                className={`px-6 py-3 rounded-2xl font-bold text-sm flex items-center gap-2.5 transition-all shadow-xl cursor-pointer ${
                  isModelReady
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-900/40 hover:scale-105'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Camera className="w-4 h-4" />
                {isModelReady ? 'Enable Webcam & Start' : 'Loading Vision AI...'}
              </button>

              <button
                onClick={onToggleSimulator}
                className="px-5 py-3 rounded-2xl font-medium text-sm bg-slate-900/90 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                Try Interactive Pose Simulator
              </button>
            </div>
          </div>
        )}

        {/* Camera Permission Denied or Device Error State */}
        {(cameraStatus === 'denied' || cameraStatus === 'error') && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-slate-950/95 backdrop-blur-md space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div className="max-w-md space-y-1.5">
              <h4 className="text-lg font-bold text-rose-300">Camera Access Blocked</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {cameraError || 'Your browser denied webcam access. Click the camera/lock icon in your browser address bar to allow permissions.'}
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => onStartCamera(videoRef.current)}
                className="px-5 py-2.5 rounded-xl font-semibold text-xs bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Camera
              </button>

              <button
                onClick={onToggleSimulator}
                className="px-5 py-2.5 rounded-xl font-semibold text-xs bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg cursor-pointer flex items-center gap-2"
              >
                <Sliders className="w-3.5 h-3.5" />
                Launch Demo Simulator
              </button>
            </div>
          </div>
        )}

        {/* Model Initialization Loading Overlay */}
        {isLoadingModel && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 bg-slate-950/90 backdrop-blur-md space-y-3">
            <div className="relative">
              <div className="w-14 h-14 rounded-full border-4 border-slate-800 border-t-emerald-400 animate-spin"></div>
              <Sparkles className="w-5 h-5 text-emerald-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-sm font-bold text-white tracking-wide">Starting Local Vision Pipeline</h4>
              <p className="text-xs text-emerald-400 font-mono animate-pulse">{loadingStep}</p>
            </div>
          </div>
        )}

        {/* Real-time Guidance Banner (Overlaid on Top of Video) */}
        {(cameraStatus === 'active' || isSimulating) && (
          <div className="absolute top-4 inset-x-4 z-20 flex flex-col sm:flex-row items-center justify-between gap-3 pointer-events-none">
            {/* Top Posture Feedback Callout */}
            <div className="glass-panel px-4 py-2.5 rounded-2xl border border-slate-700/80 shadow-xl flex items-center gap-3 backdrop-blur-xl pointer-events-auto max-w-lg">
              <div className={`p-2 rounded-xl flex-shrink-0 ${
                score >= 82
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : score >= 65
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                {score >= 82 ? <CheckCircle2 className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Live Form Feedback
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                    score >= 82 ? 'text-emerald-400' : score >= 65 ? 'text-cyan-400' : 'text-rose-400'
                  }`}>
                    {score}% Match
                  </span>
                </div>
                <p className="text-xs font-semibold text-white truncate">
                  {evaluation?.feedback?.[0] || 'Align your body with the posture silhouette'}
                </p>
              </div>
            </div>

            {/* Circular Hold Progress Ring */}
            <div className="glass-panel px-4 py-2 rounded-2xl border border-slate-700/80 shadow-xl flex items-center gap-3 backdrop-blur-xl pointer-events-auto">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 90 90">
                  <circle
                    cx="45"
                    cy="45"
                    r="40"
                    stroke="#1E293B"
                    strokeWidth="6"
                    fill="transparent"
                  />
                  <circle
                    cx="45"
                    cy="45"
                    r="40"
                    stroke={hasCompletedThisSession ? '#10B981' : isHolding ? '#06B6D4' : '#64748B'}
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  {hasCompletedThisSession ? (
                    <Award className="w-6 h-6 text-emerald-400 animate-bounce" />
                  ) : (
                    <>
                      <span className="text-sm font-extrabold font-mono text-white leading-none">
                        {targetHoldTime - holdSeconds}
                      </span>
                      <span className="text-[8px] font-mono text-slate-400 uppercase">sec</span>
                    </>
                  )}
                </div>
              </div>

              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Hold Progress
                </span>
                <span className={`text-xs font-bold ${
                  hasCompletedThisSession
                    ? 'text-emerald-400'
                    : isHolding
                    ? 'text-cyan-400 animate-pulse'
                    : 'text-slate-400'
                }`}>
                  {hasCompletedThisSession
                    ? 'Pose Mastered!'
                    : isHolding
                    ? 'Holding Form...'
                    : 'Get In Position'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Viewport Control Bar (Bottom Overlay) */}
        <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            {cameraStatus === 'active' ? (
              <button
                onClick={onStopCamera}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md"
              >
                <CameraOff className="w-3.5 h-3.5" />
                Stop Camera
              </button>
            ) : (
              <button
                onClick={() => onStartCamera(videoRef.current)}
                disabled={!isModelReady}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md"
              >
                <Camera className="w-3.5 h-3.5" />
                Start Camera
              </button>
            )}

            <button
              onClick={() => setIsMirrored(!isMirrored)}
              title="Flip webcam mirror mode"
              className={`p-2 rounded-xl text-xs font-medium border transition-all cursor-pointer backdrop-blur-md ${
                isMirrored
                  ? 'bg-slate-900/90 text-cyan-300 border-cyan-500/40'
                  : 'bg-slate-900/60 text-slate-400 border-slate-700'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowSkeleton(!showSkeleton)}
              title="Toggle skeleton overlay"
              className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer backdrop-blur-md flex items-center gap-1.5 ${
                showSkeleton
                  ? 'bg-slate-900/90 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-500 border-slate-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Skeleton</span>
            </button>

            <button
              onClick={() => setShowJointAngles(!showJointAngles)}
              title="Toggle joint angle badges"
              className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer backdrop-blur-md flex items-center gap-1.5 ${
                showJointAngles
                  ? 'bg-slate-900/90 text-amber-300 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-500 border-slate-700'
              }`}
            >
              <span className="text-[11px] font-mono">180°</span>
              <span className="hidden sm:inline">Angles</span>
            </button>
          </div>

          {/* Simulator Toggle Button */}
          <div className="pointer-events-auto">
            <button
              onClick={onToggleSimulator}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 backdrop-blur-md transition-all cursor-pointer ${
                isSimulating
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-400 shadow-lg shadow-cyan-950/50'
                  : 'bg-slate-900/80 text-cyan-400 border-slate-700 hover:bg-slate-850'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{isSimulating ? 'Close Simulator' : 'Pose Simulator'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
