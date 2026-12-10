/**
 * Yoga Data Models & TypeScript JSDoc types
 */

/**
 * @typedef {'idle' | 'candidate' | 'active' | 'completed' | 'cancelled'} AttemptState
 */

/**
 * @typedef {Object} YogaAttemptRecord
 * @property {string} attemptId
 * @property {string} userId
 * @property {string} sessionId
 * @property {string} poseId
 * @property {string} poseName
 * @property {number} attemptNumber
 * @property {string} startTimestamp
 * @property {string} endTimestamp
 * @property {number} holdDuration
 * @property {number} averageAccuracy
 * @property {number} maxAccuracy
 * @property {number} minValidAccuracy
 * @property {'high' | 'medium' | 'low' | 'unscored'} confidenceSummary
 * @property {'completed' | 'interrupted' | 'unscored'} status
 * @property {number} [improvementPercent]
 */

/**
 * @typedef {Object} YogaSessionRecord
 * @property {string} sessionId
 * @property {string} userId
 * @property {string} sessionDate
 * @property {number} totalDuration
 * @property {string[]} posesPracticed
 * @property {number} numberOfAttempts
 * @property {number} averageSessionAccuracy
 * @property {number} caloriesBurned
 * @property {YogaAttemptRecord[]} [attempts]
 */

/**
 * @typedef {Object} PoseCriterion
 * @property {string} id
 * @property {string} label
 * @property {number[]} [joints]
 * @property {number} idealAngle
 * @property {number} tolerance
 * @property {number} weight
 * @property {string} [hintTooLow]
 * @property {string} [hintTooHigh]
 */

/**
 * @typedef {Object} YogaPoseDefinition
 * @property {string} id
 * @property {string} name
 * @property {string} sanskritName
 * @property {'Beginner' | 'Intermediate' | 'Advanced'} difficulty
 * @property {string} category
 * @property {number} targetHoldTime
 * @property {number} caloriesPerMin
 * @property {string} summary
 * @property {string[]} benefits
 * @property {string[]} precautions
 * @property {string[]} instructions
 * @property {PoseCriterion[]} criteria
 */
export const ATTEMPT_STATES = {
  IDLE: 'idle',
  CANDIDATE: 'candidate',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};
