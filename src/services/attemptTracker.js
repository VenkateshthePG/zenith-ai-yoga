export const ATTEMPT_STATES = {
  IDLE: 'idle',
  CANDIDATE: 'candidate',
  ACTIVE: 'active',
  COMPLETED: 'completed'
};

export class AttemptTracker {
  constructor(options = {}) {
    this.candidateThresholdMs =
      options.candidateThresholdMs ?? 1200;

    this.releaseGracePeriodMs =
      options.releaseGracePeriodMs ?? 1800;

    this.minValidHoldSeconds =
      options.minValidHoldSeconds ?? 3;

    this.cooldownPeriodMs =
      options.cooldownPeriodMs ?? 2000;

    this.state = ATTEMPT_STATES.IDLE;

    this.currentPoseId = null;
    this.currentPoseName = null;
    this.userId = null;
    this.sessionId = `session_${Date.now()}`;

    this.attemptCount = 0;

    // Timing
    this.candidateStartTime = 0;
    this.attemptStartTime = 0;
    this.lastRecognizedTime = 0;
    this.lastCompletedTime = 0;

    // Pause tracking
    this.isPaused = false;
    this.pauseStartTime = 0;
    this.totalPausedMs = 0;

    // Accuracy measurements
    this.scoreSamples = [];
    this.attemptSource = null;
    this.predictionSamples = new Map();
    this.confidenceSamples = [];
    this.maxAccuracy = 0;
    this.minValidAccuracy = 100;

    // Callbacks
    this.onStateChange = null;
    this.onAttemptCompleted = null;
  }

  // ==========================================
  // ACTIVE CLOCK
  // ==========================================

  getActiveNow() {
    const realNow = this.isPaused
      ? this.pauseStartTime
      : Date.now();

    return realNow - this.totalPausedMs;
  }

  // ==========================================
  // PAUSE AND RESUME
  // ==========================================

  pause() {
    if (this.isPaused) return;

    this.pauseStartTime = Date.now();
    this.isPaused = true;
  }

  resume() {
    if (!this.isPaused) return;

    const now = Date.now();

    this.totalPausedMs += Math.max(
      0,
      now - this.pauseStartTime
    );

    this.pauseStartTime = 0;
    this.isPaused = false;
  }

  // ==========================================
  // TRACKER CONTEXT
  // ==========================================

  setContext({
    userId,
    sessionId,
    poseId,
    poseName
  }) {
    const userChanged =
      this.userId !== (userId ?? null);

    const sessionChanged =
      Boolean(sessionId) &&
      this.sessionId !== sessionId;

    if (userChanged || sessionChanged) {
      this.reset();
    } else if (
      this.currentPoseId &&
      this.currentPoseId !== poseId
    ) {
      if (this.state === ATTEMPT_STATES.ACTIVE) {
        this.finishAttempt('completed');
      }

      this.state = ATTEMPT_STATES.IDLE;
      this.clearAttemptData();
      this.notifyState();
    }

    this.userId = userId ?? null;

    if (sessionId) {
      this.sessionId = sessionId;
    }

    this.currentPoseId = poseId;
    this.currentPoseName = poseName;
  }

  // ==========================================
  // PROCESS LIVE FRAME
  // ==========================================

  processFrame(evaluation) {
    const now = this.getActiveNow();

    if (this.isPaused) {
      return this.getStatus(now);
    }

    if (!evaluation) {
      return this.getStatus(now);
    }

    // Cooldown between completed attempts.
    if (
      this.lastCompletedTime > 0 &&
      now - this.lastCompletedTime <
        this.cooldownPeriodMs
    ) {
      return this.getStatus(now);
    }

    const isValidScore =
      evaluation.isScorable === true &&
      typeof evaluation.score === 'number' &&
      Number.isFinite(evaluation.score) &&
      evaluation.score >= 0 &&
      evaluation.score <= 100;

    const isRecognized =
      isValidScore && evaluation.score >= 55;

    const currentScore = isValidScore
      ? evaluation.score
      : null;

    const confidence =
      Number.isFinite(evaluation.confidence)
        ? evaluation.confidence
        : 0;

    // ========================================
    // MACHINE LEARNING METADATA
    // ========================================

    const prediction = evaluation.mlPrediction;

    const mode =
      evaluation.evaluationMode ?? 'unknown';

    const source = {
      evaluationMode: mode,

      modelId:
        mode === 'ml'
          ? prediction?.model_id ?? null
          : null,

      modelName:
        mode === 'ml'
          ? prediction?.model_name ?? null
          : null,

      modelTestAccuracy:
        mode === 'ml' &&
        Number.isFinite(prediction?.model_accuracy)
          ? prediction.model_accuracy
          : null
    };

    // Prevent mixing different models or
    // evaluation sources in the same attempt.

    if (
      isRecognized &&
      this.attemptSource &&
      (
        this.attemptSource.evaluationMode !==
          source.evaluationMode ||
        this.attemptSource.modelId !==
          source.modelId
      ) &&
      [
        ATTEMPT_STATES.CANDIDATE,
        ATTEMPT_STATES.ACTIVE
      ].includes(this.state)
    ) {
      if (this.state === ATTEMPT_STATES.ACTIVE) {
        this.finishAttempt('source_changed');
      } else {
        this.clearAttemptData();
        this.state = ATTEMPT_STATES.IDLE;
        this.notifyState();
      }

      return this.getStatus(now, currentScore);
    }

    // Collect each unique backend prediction
    // only once, rather than once per camera frame.

    const collectPrediction = () => {
      if (
        mode !== 'ml' ||
        !prediction ||
        !Number.isFinite(prediction.receivedAt) ||
        prediction.status !== 'recognized' ||
        prediction.is_expected_pose !== true
      ) {
        return;
      }

      this.predictionSamples.set(
        prediction.receivedAt,
        {
          confidence:
            Number.isFinite(prediction.confidence) &&
            prediction.confidence >= 0 &&
            prediction.confidence <= 1
              ? prediction.confidence * 100
              : null,

          latency:
            Number.isFinite(
              prediction.inference_time_ms
            ) &&
            prediction.inference_time_ms >= 0
              ? prediction.inference_time_ms
              : null
        }
      );
    };

    // ========================================
    // ATTEMPT STATE MACHINE
    // ========================================

    switch (this.state) {

      case ATTEMPT_STATES.IDLE: {
        if (isRecognized) {
          this.state = ATTEMPT_STATES.CANDIDATE;
          this.candidateStartTime = now;

          this.attemptSource = source;
          this.predictionSamples.clear();

          this.notifyState();
        }

        break;
      }

      case ATTEMPT_STATES.CANDIDATE: {
        if (!isRecognized) {
          this.state = ATTEMPT_STATES.IDLE;
          this.clearAttemptData();
          this.notifyState();

        } else if (
          now - this.candidateStartTime >=
          this.candidateThresholdMs
        ) {
          this.state = ATTEMPT_STATES.ACTIVE;

          this.attemptStartTime =
            this.candidateStartTime;

          this.lastRecognizedTime = now;

          collectPrediction();

          this.scoreSamples = [currentScore];
          this.confidenceSamples = [confidence];

          this.maxAccuracy = currentScore;
          this.minValidAccuracy = currentScore;

          this.notifyState();
        }

        break;
      }

      case ATTEMPT_STATES.ACTIVE: {
        if (isRecognized) {
          this.lastRecognizedTime = now;

          collectPrediction();

          this.scoreSamples.push(currentScore);
          this.confidenceSamples.push(confidence);

          if (currentScore > this.maxAccuracy) {
            this.maxAccuracy = currentScore;
          }

          if (currentScore < this.minValidAccuracy) {
            this.minValidAccuracy = currentScore;
          }

        } else {
          // Allow temporary landmark loss.

          if (
            now - this.lastRecognizedTime >=
            this.releaseGracePeriodMs
          ) {
            this.finishAttempt('completed');
          }
        }

        break;
      }

      case ATTEMPT_STATES.COMPLETED: {
        if (!isRecognized) {
          this.state = ATTEMPT_STATES.IDLE;
          this.clearAttemptData();
          this.notifyState();
        }

        break;
      }

      default:
        break;
    }

    return this.getStatus(now, currentScore);
  }

  // ==========================================
  // CURRENT TRACKING STATUS
  // ==========================================

  getStatus(
    now = this.getActiveNow(),
    currentScore = null
  ) {
    const activeDuration =
      this.state === ATTEMPT_STATES.ACTIVE
        ? Math.max(
            0,
            Math.floor(
              (now - this.attemptStartTime) / 1000
            )
          )
        : 0;

    return {
      state: this.state,
      activeDuration,
      attemptNumber: this.attemptCount,
      currentScore
    };
  }

  // ==========================================
  // FINISH AND RECORD ATTEMPT
  // ==========================================

  finishAttempt(reason = 'completed') {
    if (this.state !== ATTEMPT_STATES.ACTIVE) {
      return null;
    }

    const now = this.getActiveNow();

    // Hold duration excludes paused time.

    const durationSeconds = Math.max(
      0,
      (
        this.lastRecognizedTime -
        this.attemptStartTime
      ) / 1000
    );

    let attemptRecord = null;

    if (
      durationSeconds >= this.minValidHoldSeconds &&
      this.scoreSamples.length > 0
    ) {
      this.attemptCount += 1;

      const totalAccuracy =
        this.scoreSamples.reduce(
          (sum, score) => sum + score,
          0
        );

      const avgAccuracy = Math.round(
        totalAccuracy / this.scoreSamples.length
      );

      const avgConfidence =
        this.confidenceSamples.length > 0
          ? Math.round(
              this.confidenceSamples.reduce(
                (sum, value) => sum + value,
                0
              ) / this.confidenceSamples.length
            )
          : 0;

      // Approximate real timestamps for history.

      const endTimestampMs = this.isPaused
        ? this.pauseStartTime
        : Date.now();

      const startTimestampMs =
        endTimestampMs -
        Math.round(durationSeconds * 1000);

      // ======================================
      // CALCULATE MODEL STATISTICS
      // ======================================

      const samples = [
        ...this.predictionSamples.values()
      ];

      const mean = key => {
        const values = samples
          .map(sample => sample[key])
          .filter(Number.isFinite);

        return values.length
          ? Number(
              (
                values.reduce(
                  (a, b) => a + b,
                  0
                ) / values.length
              ).toFixed(2)
            )
          : null;
      };

      // ======================================
      // FIRESTORE ATTEMPT RECORD
      // ======================================

      attemptRecord = {

        ...(this.attemptSource ?? {
          evaluationMode: 'unknown',
          modelId: null,
          modelName: null,
          modelTestAccuracy: null
        }),

        averagePredictionConfidence:
          mean('confidence'),

        averageInferenceTimeMs:
          mean('latency'),

        predictionSampleCount:
          samples.length,

        attemptId:
          `att_${Date.now()}_${Math.random()
            .toString(36)
            .substring(2, 7)}`,

        userId: this.userId,
        sessionId: this.sessionId,

        poseId: this.currentPoseId,
        poseName: this.currentPoseName,

        attemptNumber: this.attemptCount,

        startTimestamp: new Date(
          startTimestampMs
        ).toISOString(),

        endTimestamp: new Date(
          endTimestampMs
        ).toISOString(),

        holdDuration: durationSeconds,

        averageAccuracy: avgAccuracy,

        maxAccuracy: this.maxAccuracy,

        minValidAccuracy: this.minValidAccuracy,

        confidenceSummary:
          avgConfidence >= 75
            ? 'high'
            : avgConfidence >= 55
              ? 'medium'
              : 'low',

        status: 'completed'
      };

      this.lastCompletedTime = now;
      this.state = ATTEMPT_STATES.COMPLETED;

      this.notifyState();

      this.onAttemptCompleted?.(attemptRecord);

    } else {
      // Ignore holds shorter than three seconds.

      this.state = ATTEMPT_STATES.IDLE;
      this.notifyState();
    }

    this.clearAttemptData();

    return attemptRecord;
  }

  // ==========================================
  // MANUAL ATTEMPT COMPLETION
  // ==========================================

  manualEndAttempt() {
    if (this.isPaused) return null;

    return this.finishAttempt('manual');
  }

  // ==========================================
  // CLEAR CURRENT ATTEMPT
  // ==========================================

  clearAttemptData() {
    this.candidateStartTime = 0;
    this.attemptStartTime = 0;
    this.lastRecognizedTime = 0;

    this.scoreSamples = [];
    this.confidenceSamples = [];

    this.attemptSource = null;
    this.predictionSamples = new Map();

    this.maxAccuracy = 0;
    this.minValidAccuracy = 100;
  }

  // ==========================================
  // RESET ALL ATTEMPTS
  // ==========================================

  reset() {
    this.state = ATTEMPT_STATES.IDLE;
    this.attemptCount = 0;

    this.clearAttemptData();

    this.lastCompletedTime = 0;
    this.totalPausedMs = 0;

    if (this.isPaused) {
      this.pauseStartTime = Date.now();
    } else {
      this.pauseStartTime = 0;
    }

    this.notifyState();
  }

  // ==========================================
  // STATE CHANGE CALLBACK
  // ==========================================

  notifyState() {
    this.onStateChange?.(this.state);
  }
}