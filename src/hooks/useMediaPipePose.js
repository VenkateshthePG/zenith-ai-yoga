
import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';

import {
  FilesetResolver,
  PoseLandmarker
} from '@mediapipe/tasks-vision';

import { smoothLandmarks } from '../utils/geometry';

const LOCAL_WASM = '/wasm';

const CDN_WASM =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';

const LOCAL_MODEL =
  '/models/pose_landmarker_lite.task';

const CDN_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

export function useMediaPipePose() {
  const [isModelReady, setIsModelReady] =
    useState(false);

  const [isLoading, setIsLoading] =
    useState(true);

  const [loadingStep, setLoadingStep] =
    useState('Initializing MediaPipe...');

  const [modelError, setModelError] =
    useState(null);

  const [cameraStatus, setCameraStatus] =
    useState('idle');

  const [cameraError, setCameraError] =
    useState(null);

  const [fps, setFps] = useState(0);

  const poseLandmarkerRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);

  const previousLandmarksRef = useRef(null);
  const onLandmarksCallbackRef = useRef(null);

  const lastVideoTimeRef = useRef(-1);
  const lastTimestampRef = useRef(-1);

  const frameCountRef = useRef(0);
  const lastFpsCalcRef = useRef(0);

  const cameraRequestIdRef = useRef(0);
  const cameraActiveRef = useRef(false);

  // ---------------------------------------------
  // RESET FRAME TRACKING
  // ---------------------------------------------

  const resetFrameTracking = useCallback(() => {
    previousLandmarksRef.current = null;
    lastVideoTimeRef.current = -1;
    lastTimestampRef.current = -1;

    frameCountRef.current = 0;
    lastFpsCalcRef.current = performance.now();

    setFps(0);
  }, []);

  // ---------------------------------------------
  // INITIALIZE MEDIAPIPE
  // ---------------------------------------------

  useEffect(() => {
    let cancelled = false;
    let createdLandmarker = null;

    async function initialize() {
      setIsLoading(true);
      setIsModelReady(false);
      setModelError(null);

      try {
        setLoadingStep(
          'Loading MediaPipe Vision runtime...'
        );

        let vision;

        try {
          vision =
            await FilesetResolver.forVisionTasks(
              LOCAL_WASM
            );
        } catch (error) {
          console.warn(
            'Local WASM unavailable:',
            error
          );

          vision =
            await FilesetResolver.forVisionTasks(
              CDN_WASM
            );
        }

        if (cancelled) return;

        setLoadingStep(
          'Loading pose detection model...'
        );

        const attempts = [
          {
            path: LOCAL_MODEL,
            delegate: 'GPU'
          },
          {
            path: LOCAL_MODEL,
            delegate: 'CPU'
          },
          {
            path: CDN_MODEL,
            delegate: 'CPU'
          }
        ];

        let lastError = null;

        for (const attempt of attempts) {
          if (cancelled) break;

          try {
            createdLandmarker =
              await PoseLandmarker.createFromOptions(
                vision,
                {
                  baseOptions: {
                    modelAssetPath: attempt.path,
                    delegate: attempt.delegate
                  },
                  runningMode: 'VIDEO',
                  numPoses: 1,
                  minPoseDetectionConfidence: 0.5,
                  minPosePresenceConfidence: 0.5,
                  minTrackingConfidence: 0.5
                }
              );

            break;
          } catch (error) {
            lastError = error;

            console.warn(
              `Model initialization failed (${attempt.delegate}):`,
              error
            );
          }
        }

        if (cancelled) {
          createdLandmarker?.close();
          return;
        }

        if (!createdLandmarker) {
          throw (
            lastError ||
            new Error(
              'Could not initialize the pose model.'
            )
          );
        }

        poseLandmarkerRef.current =
          createdLandmarker;

        setIsModelReady(true);
        setLoadingStep(
          'Pose detection engine ready!'
        );
      } catch (error) {
        if (!cancelled) {
          console.error(
            'MediaPipe initialization error:',
            error
          );

          setModelError(
            error?.message ||
              'Failed to initialize MediaPipe.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
      cameraActiveRef.current = false;
      cameraRequestIdRef.current += 1;

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(
          animationFrameRef.current
        );
        animationFrameRef.current = null;
      }

      streamRef.current
        ?.getTracks()
        .forEach(track => track.stop());

      streamRef.current = null;

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      createdLandmarker?.close();

      if (
        poseLandmarkerRef.current ===
        createdLandmarker
      ) {
        poseLandmarkerRef.current = null;
      }
    };
  }, []);

  // ---------------------------------------------
  // REAL-TIME FRAME PROCESSING
  // ---------------------------------------------

  const processFrame = useCallback(() => {
    if (!cameraActiveRef.current) {
      return;
    }

    const video = videoRef.current;
    const landmarker = poseLandmarkerRef.current;

    if (
      video &&
      landmarker &&
      video.readyState >=
        HTMLMediaElement.HAVE_CURRENT_DATA &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      if (
        video.currentTime !==
        lastVideoTimeRef.current
      ) {
        lastVideoTimeRef.current =
          video.currentTime;

        let timestamp = performance.now();

        if (
          timestamp <= lastTimestampRef.current
        ) {
          timestamp =
            lastTimestampRef.current + 1;
        }

        lastTimestampRef.current = timestamp;

        const dimensions = {
          width: video.videoWidth,
          height: video.videoHeight
        };

        try {
          const results =
            landmarker.detectForVideo(
              video,
              timestamp
            );

          const rawLandmarks =
            results?.landmarks?.[0];

          const worldLandmarks =
            results?.worldLandmarks?.[0] ??
            null;

          if (
            Array.isArray(rawLandmarks) &&
            rawLandmarks.length === 33
          ) {
            const smoothed =
              smoothLandmarks(
                rawLandmarks,
                previousLandmarksRef.current,
                0.5
              );

            previousLandmarksRef.current =
              smoothed;

            // Third argument contains the real
            // camera width and height.
            onLandmarksCallbackRef.current?.(
              smoothed,
              worldLandmarks,
              dimensions
            );
          } else {
            previousLandmarksRef.current =
              null;

            onLandmarksCallbackRef.current?.(
              null,
              null,
              dimensions
            );
          }
        } catch (error) {
          console.warn(
            'Pose detection error:',
            error
          );

          previousLandmarksRef.current =
            null;

          onLandmarksCallbackRef.current?.(
            null,
            null,
            dimensions
          );
        }

        frameCountRef.current += 1;

        const now = performance.now();
        const elapsed =
          now - lastFpsCalcRef.current;

        if (elapsed >= 1000) {
          setFps(
            Math.round(
              frameCountRef.current *
                1000 /
                elapsed
            )
          );

          frameCountRef.current = 0;
          lastFpsCalcRef.current = now;
        }
      }
    }

    if (cameraActiveRef.current) {
      animationFrameRef.current =
        requestAnimationFrame(processFrame);
    }
  }, []);

  // ---------------------------------------------
  // STOP CAMERA
  // ---------------------------------------------

  const stopCamera = useCallback(() => {
    cameraRequestIdRef.current += 1;
    cameraActiveRef.current = false;

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(
        animationFrameRef.current
      );

      animationFrameRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach(track => track.stop());

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }

    resetFrameTracking();

    onLandmarksCallbackRef.current?.(
      null,
      null,
      null
    );

    setCameraStatus('idle');
    setCameraError(null);
  }, [resetFrameTracking]);

  // ---------------------------------------------
  // START CAMERA
  // ---------------------------------------------

  const startCamera = useCallback(
    async videoElement => {
      if (
        !videoElement ||
        !poseLandmarkerRef.current
      ) {
        setCameraError(
          'The camera element or pose model is not ready.'
        );

        return false;
      }

      // Stop previous camera before starting
      // a new request.
      stopCamera();

      const requestId =
        ++cameraRequestIdRef.current;

      videoRef.current = videoElement;

      setCameraStatus('requesting');
      setCameraError(null);

      let stream = null;

      try {
        if (
          !navigator.mediaDevices?.getUserMedia
        ) {
          throw new Error(
            'Camera access requires a supported browser and a secure connection.'
          );
        }

        stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: 'user',
              frameRate: { ideal: 30 }
            },
            audio: false
          });

        // Camera may have been stopped while
        // the permission dialog was open.
        if (
          requestId !==
          cameraRequestIdRef.current
        ) {
          stream
            .getTracks()
            .forEach(track => track.stop());

          return false;
        }

        streamRef.current = stream;

        videoElement.srcObject = stream;

        await videoElement.play();

        if (
          requestId !==
          cameraRequestIdRef.current
        ) {
          stream
            .getTracks()
            .forEach(track => track.stop());

          return false;
        }

        resetFrameTracking();

        cameraActiveRef.current = true;

        setCameraStatus('active');

        animationFrameRef.current =
          requestAnimationFrame(processFrame);

        return true;
      } catch (error) {
        console.error(
          'Camera access error:',
          error
        );

        // Ignore errors from an obsolete request.
        if (
          requestId !==
          cameraRequestIdRef.current
        ) {
          stream
            ?.getTracks()
            .forEach(track => track.stop());

          return false;
        }

        stream
          ?.getTracks()
          .forEach(track => track.stop());

        streamRef.current = null;
        cameraActiveRef.current = false;

        if (
          videoRef.current === videoElement
        ) {
          videoElement.srcObject = null;
          videoRef.current = null;
        }

        const denied =
          error?.name === 'NotAllowedError' ||
          error?.name ===
            'PermissionDeniedError';

        setCameraStatus(
          denied ? 'denied' : 'error'
        );

        setCameraError(
          denied
            ? 'Camera permission was denied. Allow camera access in your browser.'
            : error?.message ||
                'Failed to start the camera.'
        );

        return false;
      }
    },
    [processFrame, resetFrameTracking, stopCamera]
  );

  // ---------------------------------------------
  // REGISTER CALLBACK
  // ---------------------------------------------

  const registerLandmarkCallback = useCallback(
    callback => {
      onLandmarksCallbackRef.current =
        typeof callback === 'function'
          ? callback
          : null;
    },
    []
  );

  // ---------------------------------------------
  // RETURN HOOK API
  // ---------------------------------------------

  return {
    isModelReady,
    isLoading,
    loadingStep,
    modelError,
    cameraStatus,
    cameraError,
    fps,
    startCamera,
    stopCamera,
    registerLandmarkCallback,
    retryModel: () =>
      window.location.reload()
  };
}
