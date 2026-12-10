/**
 * Local storage manager for tracking yoga sessions, hold streaks, and progress records.
 */

const STORAGE_KEYS = {
  SESSIONS: 'zenith_yoga_sessions',
  STREAK: 'zenith_yoga_streak',
  STATS: 'zenith_yoga_stats',
  USER_PREFS: 'zenith_yoga_prefs'
};

export function getSessionHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    return raw ? JSON.parse(raw) : getInitialMockHistory();
  } catch (e) {
    return getInitialMockHistory();
  }
}

export function saveSessionRecord(record) {
  try {
    const history = getSessionHistory();
    const updated = [record, ...history].slice(0, 50); // Keep last 50
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updated));
    updateCumulativeStats(record);
    return updated;
  } catch (e) {
    console.warn('Failed to save session to localStorage', e);
    return [];
  }
}

export function getCumulativeStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}

  return {
    totalSessions: 12,
    totalMinutes: 145,
    posesMastered: 4,
    bestHoldSeconds: 45,
    averageAccuracy: 88,
    caloriesBurnedTotal: 380,
  };
}

function updateCumulativeStats(newRecord) {
  try {
    const current = getCumulativeStats();
    const durationMinutes = Math.round((newRecord.durationSeconds || 0) / 60);
    const updated = {
      totalSessions: current.totalSessions + 1,
      totalMinutes: current.totalMinutes + Math.max(1, durationMinutes),
      posesMastered: Math.min(5, Math.max(current.posesMastered, newRecord.posesCompleted?.length || 1)),
      bestHoldSeconds: Math.max(current.bestHoldSeconds, newRecord.bestHoldSeconds || 0),
      averageAccuracy: Math.round((current.averageAccuracy * 4 + (newRecord.averageScore || 85)) / 5),
      caloriesBurnedTotal: current.caloriesBurnedTotal + (newRecord.caloriesBurned || 15)
    };
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
  } catch (e) {}
}

export function getUserPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PREFS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    voiceEnabled: true,
    soundFxEnabled: true,
    showSkeleton: true,
    showAngles: true,
    mirrorWebcam: true,
    targetHoldSeconds: 20
  };
}

export function saveUserPreferences(prefs) {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PREFS, JSON.stringify(prefs));
  } catch (e) {}
}

function getInitialMockHistory() {
  return [
    {
      id: 'sess-1',
      date: new Date(Date.now() - 86400000 * 2).toISOString(),
      durationSeconds: 720,
      posesCompleted: ['mountain', 'warrior2', 'chair'],
      averageScore: 91,
      bestHoldSeconds: 30,
      caloriesBurned: 52
    },
    {
      id: 'sess-2',
      date: new Date(Date.now() - 86400000).toISOString(),
      durationSeconds: 900,
      posesCompleted: ['mountain', 'tree', 'warrior2', 'chair'],
      averageScore: 87,
      bestHoldSeconds: 25,
      caloriesBurned: 68
    }
  ];
}
