# Zenith AI Yoga Trainer & Diet Plan Platform

An advanced, full-stack AI-powered yoga training web application built with **React**, **Vite**, **Tailwind CSS**, **MediaPipe Pose Landmarker**, **Web Speech API**, **Recharts**, and **Firebase (Authentication & Cloud Firestore)**.

---

## 🌟 Key Features

### 1. Real-Time AI Yoga Pose Detection (MediaPipe WebAssembly)
- **100% On-Device Processing**: Webcam frames are processed purely inside your browser memory using local WebAssembly binaries. Video is **never uploaded, recorded, or transmitted to any server**.
- **33-Point Human Biometric Landmark Tracking**: Tracks shoulders, elbows, wrists, hips, knees, ankles, feet, and head with sub-pixel precision.
- **Dynamic Glowing Neon Skeleton Overlay**: High-contrast, real-time skeleton canvas overlay color-coded according to alignment status (Emerald for target form, Cyan for minor adjustments, Coral for deviations).
- **Interactive Pose Simulator**: Built-in 3D simulation sliders allowing you to test pose detection and feedback even without a physical webcam.

### 2. Biomechanical Posture Analysis & Heuristic Accuracy
- Evaluates the **7 Classical Core Asanas**:
  1. **Mountain Pose (*Tadasana*)** — Spinal verticality, grounded stance, shoulder leveling.
  2. **Tree Pose (*Vrikshasana*)** — Single-leg balance rooting, lifted knee hip opener, prayer hands symmetry.
  3. **Warrior II (*Virabhadrasana II*)** — 90° front knee lunge, straight back leg, horizontal arm span.
  4. **Chair Pose (*Utkatasana*)** — Squat depth, hip hinge, upward arm reach along ears.
  5. **Triangle Pose (*Trikonasana*)** — Lateral torso extension, 180° vertical arm span, straight legs with micro-bends.
  6. **Cobra Pose (*Bhujangasana*)** — Prone spine extension, chest lift, tucked elbows.
  7. **Downward-Facing Dog (*Adho Mukha Svanasana*)** — Inverted 'V' 80° hip apex, arm-to-spine alignment.
- **Biometric Accuracy Percentage (0–100%)**: Multi-frame Exponential Moving Average (EMA) smoothing for stable readouts.
- **Reliability Guard**: Displays `"Unable to score"` if landmarks are obscured or confidence falls below safe visibility thresholds.
- **Safety First**: Non-medical heuristic disclaimer and guidance to stop immediately if experiencing pain.

### 3. Automatic Yoga Attempt Tracking (State Machine)
- **Autonomous Attempt Detection**:
  - `IDLE` → `CANDIDATE` (pose recognized for >1.2s) → `ACTIVE` (officially logging hold duration, minimum/maximum/average accuracy) → `COMPLETED`.
- **Debounce & Grace Period (1.8s)**: Prevents premature termination from momentary tracking occlusion.
- **Cooldown (2.0s)**: Eliminates accidental duplicate logs.
- **Metrics Logged Per Attempt**: Attempt ID, pose name, attempt number, start/end timestamps, hold duration, average accuracy, peak accuracy, detection confidence summary.

### 4. Holistic Yogic Diet Plan Module (Zero Chatbot)
- **Weekly Meal Planning Calendar**: Monday through Sunday meal breakdowns.
- **Meal Types**: Breakfast, lunch, dinner, and midday prana snacks.
- **Indian Culinary Classics**: Poha with roasted peanuts, Idli Sambar, Semolina Upma, Dal Roti Sabzi, Rajma Chawal, Paneer with Sprouted Salad, Moong Dal Khichdi, and Roasted Makhana / Chana.
- **Dietary Filter Options**: 100% Vegetarian (Sattvic), All Whole Foods, and Non-Vegetarian.
- **Allergen Filters**: Gluten-free, dairy-free, peanut-free, tree nut-free.
- **Hydration Tracker**: Daily 2.5-liter water intake logger.
- **Interactive Meal Swapping**: Swap any dish with an alternate nutritious recipe.
- **Firestore Persistence**: Save your weekly customized nutrition plans to Cloud Firestore.

### 5. AI Voice Yoga Coach (Web Speech API)
- Intelligent text-to-speech feedback announcing prioritized posture corrections and praise.
- Rate-limiting and deduplication prevent repetitive or overlapping speech.
- Volume, speech rate sliders, and one-click mute/unmute.
- Purely text-to-speech — **no microphone permissions requested**.

### 6. Accuracy History, Dashboard & Recharts Analytics
- **Accuracy History Table**: Shows every completed attempt with chronological improvement deltas (`+6%`, `+9%`).
- **Recharts Interactive Graphs**:
  - Accuracy progression curve across sequential attempts.
  - Average vs. peak accuracy by pose comparison.
  - Weekly practice consistency and minutes.
- **Drill-down Workout History**: Session log with nested attempt cards.

### 7. Firebase Authentication & Cloud Firestore
- User signup, email/password login, logout, password reset, and user profile management.
- **Zero-Block Fallback**: If Firebase credentials are not yet configured in `.env`, the app automatically operates in Local Demo Mode, ensuring 100% testability out of the box!

---

## 🛠️ Project Structure

```text
ai-yoga-trainer/
├── public/
│   ├── models/
│   │   └── pose_landmarker_lite.task   # MediaPipe local model (5.7 MB)
│   └── wasm/                           # Local Vision WebAssembly binaries
├── src/
│   ├── components/
│   │   ├── AngleInspector.jsx          # Live biometric joint angle gauges
│   │   ├── AuthModal.jsx               # Firebase signup, login, reset modal
│   │   ├── DemoPoseSimulator.jsx       # Interactive slider pose simulator
│   │   ├── Header.jsx                  # Navigation & status bar
│   │   ├── Navbar.jsx                  # Top toolbar & controls
│   │   ├── PoseLibraryView.jsx         # Pose directory cards
│   │   ├── PoseSelector.jsx            # Asana carousel selector
│   │   ├── PoseViewer.jsx              # Video + Canvas HUD renderer
│   │   ├── PostureFeedbackPanel.jsx    # Real-time criteria checklist
│   │   ├── ProgressCharts.jsx          # Historical chart components
│   │   ├── SafetyModal.jsx             # Medical disclaimer & guidelines
│   │   ├── SessionStats.jsx            # Active workout counters
│   │   ├── Sidebar.jsx                 # Responsive sidebar navigation
│   │   └── VoiceControls.jsx           # Web Speech API controls
│   ├── data/
│   │   ├── mealOptions.js              # Indian & global wholesome meal database
│   │   └── poses.js                    # 7 classical yoga asanas definitions
│   ├── hooks/
│   │   ├── useAttemptTracker.js        # Attempt state machine hook
│   │   ├── useAuth.jsx                 # Firebase authentication context
│   │   └── useMediaPipePose.js         # MediaPipe PoseLandmarker lifecycle
│   ├── pages/
│   │   ├── AccuracyHistory.jsx         # Attempt audit log & Recharts
│   │   ├── Dashboard.jsx               # Main analytics dashboard
│   │   ├── DietPlan.jsx                # Weekly meal planner & hydration
│   │   ├── LiveTrainer.jsx             # AI vision studio viewport
│   │   ├── PoseLibrary.jsx             # Asana encyclopedia
│   │   ├── Settings.jsx                # Profile & Firebase connection status
│   │   └── WorkoutHistory.jsx          # Completed sessions drill-down
│   ├── services/
│   │   ├── attemptTracker.js           # Attempt state machine engine
│   │   └── firebase.js                 # Firebase Auth & Cloud Firestore
│   ├── types/
│   │   ├── diet.js                     # Meal & nutrition JSDoc types
│   │   └── yoga.js                     # Attempt & pose JSDoc types
│   ├── utils/
│   │   ├── geometry.js                 # Vector angles & EMA smoothing
│   │   ├── poseEvaluator.js            # 7-pose heuristic alignment scoring
│   │   ├── soundEffects.js             # Web Audio API harmonic chimes
│   │   ├── speechSynthesizer.js        # Web Speech API coach
│   │   └── storage.js                  # Local storage persistence
│   ├── App.jsx                         # Main application coordinator
│   └── main.jsx                        # React root entrypoint
├── firestore.rules                     # Cloud Firestore security rules
├── .env.example                        # Firebase environment variables template
├── package.json                        # Dependencies and scripts
└── vite.config.js                      # Vite development & build config
```

---

## 🚀 Setup & Execution Instructions

### 1. Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** or **pnpm**

### 2. Installation
```powershell
cd C:\Users\athar\.gemini\antigravity\scratch\ai-yoga-trainer
npm install
```

### 3. Running Development Server
```powershell
npm run dev
```
The server will start at `http://localhost:5173`. Open this URL in any modern browser (Chrome, Edge, Brave, Firefox, Safari).

### 4. Production Build
```powershell
npm run build
npm run preview
```

---

## 🔐 Firebase Configuration (Optional for Cloud Sync)

The application works out of the box in **Local Demo Mode** without any setup. To connect your live Firebase project:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** (Email/Password provider).
3. Create a **Cloud Firestore** database.
4. Copy `.env.example` to `.env` in the project root:
   ```env
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
   ```
5. Deploy `firestore.rules` using the Firebase CLI:
   ```powershell
   firebase deploy --only firestore:rules
   ```

---

## 🧘‍♂️ Safety & Biomechanical Disclaimer
*Zenith AI Yoga Trainer provides heuristic posture similarity estimates for fitness, mobility awareness, and educational purposes. It does not provide clinical or medical diagnoses. Always consult a qualified health professional before beginning any new physical regimen, and discontinue immediately if you experience sharp, pinching, or joint pain.*
