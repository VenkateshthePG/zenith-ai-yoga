
import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';

import {
  AttemptTracker,
  ATTEMPT_STATES
} from '../services/attemptTracker';

export function useAttemptTracker({
  userId,
  sessionId,
  poseId,
  poseName,
  onAttemptSaved,
  isPaused = false
}) {
  const [attemptState, setAttemptState] = useState(
    ATTEMPT_STATES.IDLE
  );

  const [activeDuration, setActiveDuration] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [lastAttempt, setLastAttempt] = useState(null);

  const trackerRef = useRef(null);
  const callbackRef = useRef(onAttemptSaved);
  const pausedRef = useRef(isPaused);

  if (!trackerRef.current) {
    trackerRef.current = new AttemptTracker();
  }

  // Keep callback current without reinitializing the tracker.
  useEffect(() => {
    callbackRef.current = onAttemptSaved;
  }, [onAttemptSaved]);

  // Configure tracker context and callbacks.
  useEffect(() => {
    const tracker = trackerRef.current;

    tracker.setContext({
      userId,
      sessionId,
      poseId,
      poseName
    });

    tracker.onStateChange = newState => {
      setAttemptState(newState);
    };

    tracker.onAttemptCompleted = record => {
      setLastAttempt(record);
      callbackRef.current?.(record);
    };
  }, [userId, sessionId, poseId, poseName]);

  // Synchronize pause state with the underlying tracker.
  useEffect(() => {
    pausedRef.current = isPaused;

    const tracker = trackerRef.current;

    if (isPaused) {
      tracker.pause?.();
    } else {
      tracker.resume?.();
    }
  }, [isPaused]);

  // Process a frame only while the session is active.
  const processFrame = useCallback(evaluation => {
    if (
      pausedRef.current ||
      !trackerRef.current ||
      !evaluation
    ) {
      return;
    }

    const result = trackerRef.current.processFrame(evaluation);

    if (!result) return;

    setActiveDuration(result.activeDuration ?? 0);
    setAttemptCount(result.attemptNumber ?? 0);
  }, []);

  // Manually complete the current attempt.
  const manualEndAttempt = useCallback(() => {
    if (pausedRef.current || !trackerRef.current) {
      return;
    }

    trackerRef.current.manualEndAttempt();
  }, []);

  // Reset attempt tracking.
  const resetAttempts = useCallback(() => {
    if (!trackerRef.current) return;

    trackerRef.current.reset();

    setAttemptCount(0);
    setActiveDuration(0);
    setAttemptState(ATTEMPT_STATES.IDLE);
    setLastAttempt(null);
  }, []);

  return {
    attemptState,
    activeDuration,
    attemptCount,
    lastAttempt,
    processFrame,
    manualEndAttempt,
    resetAttempts
  };
}
