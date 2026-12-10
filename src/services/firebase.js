import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  connectAuthEmulator
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit,
  serverTimestamp,
  connectFirestoreEmulator
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey.trim() !== '' &&
  firebaseConfig.apiKey !== 'your_firebase_api_key_here' &&
  firebaseConfig.projectId &&
  firebaseConfig.projectId.trim() !== '' &&
  firebaseConfig.projectId !== 'your_project_id'
);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);

    // Ensure persistent login across page refreshes
    setPersistence(auth, browserLocalPersistence).catch((err) => {
      console.warn('Firebase persistence warning:', err);
    });

    // Optional: Connect to local emulators if configured in .env
    if (import.meta.env.VITE_FIREBASE_USE_EMULATOR === 'true') {
      try {
        connectAuthEmulator(auth, 'http://localhost:9099');
        connectFirestoreEmulator(db, 'localhost', 8080);
        console.log('Connected to Firebase Auth & Firestore Emulators.');
      } catch (e) {
        // Emulator already connected
      }
    }
  } catch (err) {
    console.error('Firebase initialization error:', err);
  }
}

export { auth, db };

// Helper to map Firebase Auth error codes to user-friendly messages
export function mapAuthError(errorCode, defaultMessage) {
  switch (errorCode) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please verify your credentials.';
    case 'auth/user-not-found':
      return 'No account exists with this email address. Please sign up first.';
    case 'auth/email-already-in-use':
      return 'This email address is already in use by another account.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/too-many-requests':
      return 'Access temporarily disabled due to many failed login attempts. Please reset password or try later.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection.';
    default:
      return defaultMessage || 'Authentication failed. Please check your credentials and try again.';
  }
}

// ----------------- REAL AUTHENTICATION METHODS -----------------

export async function loginUser(email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Please add your VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID to .env');
  }

  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) throw new Error('Email address is required.');
  if (!password) throw new Error('Password is required.');

  try {
    const userCredential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
    return userCredential.user;
  } catch (error) {
    const friendlyMessage = mapAuthError(error.code, error.message);
    const err = new Error(friendlyMessage);
    err.code = error.code;
    throw err;
  }
}

export async function signupUser(name, email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Please add your VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID to .env');
  }

  const trimmedName = (name || '').trim();
  const trimmedEmail = (email || '').trim();

  if (!trimmedName) throw new Error('Full name is required.');
  if (!trimmedEmail) throw new Error('Email address is required.');
  if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.');

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
    const user = userCredential.user;

    // Set display name in Firebase Auth
    await updateProfile(user, { displayName: trimmedName });

    // Create user profile document in Firestore under users/{uid}
    if (db) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        userId: user.uid,
        name: trimmedName,
        email: trimmedEmail,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp()
      }, { merge: true });
    }

    return user;
  } catch (error) {
    const friendlyMessage = mapAuthError(error.code, error.message);
    const err = new Error(friendlyMessage);
    err.code = error.code;
    throw err;
  }
}

export async function logoutUser() {
  if (auth) {
    await signOut(auth);
  }
}

export async function resetPassword(email) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Please add your Firebase credentials to .env');
  }

  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) throw new Error('Please enter your registered email address.');

  try {
    await sendPasswordResetEmail(auth, trimmedEmail);
    return true;
  } catch (error) {
    const friendlyMessage = mapAuthError(error.code, error.message);
    const err = new Error(friendlyMessage);
    err.code = error.code;
    throw err;
  }
}

export function subscribeToAuthChanges(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (user) => {
      callback(user);
    });
  }
  // When Firebase is not configured, user is strictly null (unauthenticated)
  callback(null);
  return () => {};
}

// ----------------- USER-ISOLATED FIRESTORE METHODS -----------------
// Recommended Firestore Structure:
// users/{uid}/yogaAttempts/{attemptId}
// users/{uid}/yogaSessions/{sessionId}
// users/{uid}/dietPlans/current

/**
 * Save an individual yoga attempt under users/{uid}/yogaAttempts/{attemptId}
 */

export async function saveAttempt(attemptRecord) {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase Firestore is not configured. Check your .env file.'
    );
  }

  const currentUser = auth?.currentUser;

  if (!currentUser) {
    throw new Error(
      'You must be logged in to save a yoga attempt.'
    );
  }

  const uid = currentUser.uid;

  if (
    attemptRecord.userId &&
    attemptRecord.userId !== uid
  ) {
    throw new Error(
      'Attempt user ID does not match the logged-in user.'
    );
  }

  if (!attemptRecord.attemptId) {
    throw new Error('Attempt ID is missing.');
  }

  try {
    const attemptDocRef = doc(
      db,
      'users',
      uid,
      'yogaAttempts',
      attemptRecord.attemptId
    );

    const payload = {
      ...attemptRecord,
      userId: uid,
      createdAt: serverTimestamp()
    };

    await setDoc(attemptDocRef, payload);

    console.log(
      'Yoga attempt successfully saved to Firestore:',
      attemptDocRef.path
    );

    return {
      ...attemptRecord,
      userId: uid
    };
  } catch (error) {
    console.error(
      'Failed to save yoga attempt:',
      error.code,
      error.message
    );

    throw error;
  }
}


/**
 * Fetch all attempts for a specific user from users/{uid}/yogaAttempts
 */

export async function fetchUserAttempts(userId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase Firestore is not configured.'
    );
  }

  const currentUser = auth?.currentUser;

  if (!currentUser) {
    throw new Error(
      'Please log in to view Accuracy History.'
    );
  }

  if (!userId || userId !== currentUser.uid) {
    throw new Error(
      'Invalid user ID for Accuracy History.'
    );
  }

  try {
    const attemptsColl = collection(
      db,
      'users',
      currentUser.uid,
      'yogaAttempts'
    );

    // Fetch documents without requiring startTimestamp.
    const snapshot = await getDocs(attemptsColl);

    const attempts = snapshot.docs.map((document) => ({
      ...document.data(),
      attemptId: document.id
    }));

    // Sort by the saved start time, newest first.
    attempts.sort((a, b) => {
      const timeA = Date.parse(a.startTimestamp || '') || 0;
      const timeB = Date.parse(b.startTimestamp || '') || 0;

      return timeB - timeA;
    });

    console.log(
      'Accuracy History: fetched attempts:',
      attempts.length
    );

    return attempts;
  } catch (error) {
    console.error(
      'Error loading Accuracy History:',
      error.code,
      error.message
    );

    throw error;
  }
}


/**
 * Save a completed yoga session under users/{uid}/yogaSessions/{sessionId}
 */

export async function saveSession(sessionRecord) {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase Firestore is not configured. Check your .env file.'
    );
  }

  const currentUser = auth?.currentUser;

  if (!currentUser) {
    throw new Error(
      'You must be logged in to save a yoga session.'
    );
  }

  const uid = currentUser.uid;

  if (
    sessionRecord.userId &&
    sessionRecord.userId !== uid
  ) {
    throw new Error(
      'Session user ID does not match the logged-in user.'
    );
  }

  if (
    typeof sessionRecord.sessionId !== 'string' ||
    !sessionRecord.sessionId.trim()
  ) {
    throw new Error('Session ID is missing.');
  }

  try {
    const sessionDocRef = doc(
      db,
      'users',
      uid,
      'yogaSessions',
      sessionRecord.sessionId
    );

    const payload = {
      ...sessionRecord,
      userId: uid,
      totalDuration:
        typeof sessionRecord.totalDuration === 'number' &&
        Number.isFinite(sessionRecord.totalDuration)
          ? Math.max(0, sessionRecord.totalDuration)
          : 0,
      createdAt: serverTimestamp()
    };

    await setDoc(sessionDocRef, payload);

    console.log(
      'Yoga session successfully saved to Firestore:',
      sessionDocRef.path
    );

    return {
      ...payload,
      createdAt: new Date().toISOString()
    };
  } catch (error) {
    console.error(
      'Failed to save yoga session:',
      error.code,
      error.message
    );

    throw error;
  }
}

/**
 * Fetch completed sessions for a specific user from users/{uid}/yogaSessions
 */
export async function fetchUserSessions(userId) {
  if (!userId || userId === 'guest_user') return [];

  if (isFirebaseConfigured && db) {
    try {
      const sessionsColl = collection(db, 'users', userId, 'yogaSessions');
      const q = query(sessionsColl, orderBy('sessionDate', 'desc'), limit(50));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach((d) => list.push(d.data()));
      return list;
    } catch (err) {
      console.warn('Firestore fetchUserSessions error:', err);
      return [];
    }
  }

  return [];
}

/**
 * Save user diet preferences under users/{uid}/dietPlans/current
 */
export async function saveDietPreferences(userId, dietData) {
  if (!userId || userId === 'guest_user') return null;

  if (isFirebaseConfigured && db) {
    try {
      const dietDocRef = doc(db, 'users', userId, 'dietPlans', 'current');
      const payload = {
        ...dietData,
        userId,
        updatedAt: serverTimestamp()
      };
      await setDoc(dietDocRef, payload, { merge: true });
      return payload;
    } catch (err) {
      console.error('Firestore saveDietPreferences error:', err);
      throw err;
    }
  }

  return null;
}

/**
 * Fetch user diet preferences from users/{uid}/dietPlans/current
 */
export async function fetchDietPreferences(userId) {
  if (!userId || userId === 'guest_user') return null;

  if (isFirebaseConfigured && db) {
    try {
      const dietDocRef = doc(db, 'users', userId, 'dietPlans', 'current');
      const snap = await getDoc(dietDocRef);
      if (snap.exists()) {
        return snap.data();
      }
    } catch (err) {
      console.warn('Firestore fetchDietPreferences error:', err);
    }
  }

  return null;
}
// ==========================================
// USER MODEL-WISE PERFORMANCE STATISTICS
// ==========================================

export async function fetchUserModelStatistics(userId) {

  const attempts = await fetchUserAttempts(userId);

  const groups = new Map();

  // Group ML attempts by model.

  for (const attempt of attempts) {

    if (
      attempt.evaluationMode !== 'ml' ||
      !attempt.modelId
    ) {
      continue;
    }

    if (!groups.has(attempt.modelId)) {
      groups.set(attempt.modelId, []);
    }

    groups.get(attempt.modelId).push(attempt);
  }

  // Calculate average of valid measurements.

  const mean = (rows, key) => {

    const values = rows
      .map(row => row[key])
      .filter(Number.isFinite);

    if (values.length === 0) {
      return null;
    }

    return Number(
      (
        values.reduce(
          (sum, value) => sum + value,
          0
        ) / values.length
      ).toFixed(2)
    );
  };

  // Generate model-wise statistics.

  return [...groups]
    .map(([modelId, rows]) => ({

      modelId,

      modelName:
        rows[0].modelName ?? modelId,

      totalAttempts:
        rows.length,

      averageAccuracy:
        mean(rows, 'averageAccuracy'),

      averagePredictionConfidence:
        mean(
          rows,
          'averagePredictionConfidence'
        ),

      averageInferenceTimeMs:
        mean(
          rows,
          'averageInferenceTimeMs'
        ),

      modelTestAccuracy:
        rows[0].modelTestAccuracy ?? null

    }))
    .sort(
      (a, b) =>
        b.totalAttempts - a.totalAttempts
    );
}