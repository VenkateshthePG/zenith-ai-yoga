import { POSE_LANDMARKS } from '../utils/geometry';

export const YOGA_POSES = [
  {
    id: 'mountain',
    name: 'Mountain Pose',
    sanskritName: 'Tadasana',
    difficulty: 'Beginner',
    category: 'Standing & Alignment',
    targetHoldTime: 15,
    caloriesPerMin: 2.5,
    summary: 'The foundational standing posture fostering grounding, steady breathing, and pure spinal elongation.',
    benefits: [
      'Improves posture and spinal awareness',
      'Strengthens thighs, knees, and ankles',
      'Firms abdomen and glutes',
      'Reduces flat feet symptoms'
    ],
    precautions: [
      'Avoid hyperextending (locking) the knees',
      'Keep shoulders soft and away from ears',
      'Distribute weight evenly across all four foot corners'
    ],
    instructions: [
      'Stand tall with feet parallel, either touching or hip-width apart.',
      'Engage your quadriceps and lift the kneecaps gently without locking.',
      'Stack your hips over your ankles, shoulders directly over your hips.',
      'Draw your shoulder blades down your back; arms straight by your sides with palms facing forward.',
      'Lengthen through the crown of your head while softening your jaw and gaze.'
    ],
    criteria: [
      {
        id: 'left_knee',
        label: 'Left Leg Straightness',
        joints: [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
        idealAngle: 175,
        tolerance: 15,
        weight: 1.0,
        hintTooLow: 'Straighten your left knee without locking it completely.',
        hintTooHigh: 'Keep a micro-softness in the knee; avoid hyperextension.'
      },
      {
        id: 'right_knee',
        label: 'Right Leg Straightness',
        joints: [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
        idealAngle: 175,
        tolerance: 15,
        weight: 1.0,
        hintTooLow: 'Straighten your right knee without locking it completely.',
        hintTooHigh: 'Keep a micro-softness in the knee; avoid hyperextension.'
      },
      {
        id: 'left_hip_spine',
        label: 'Left Hip & Spine Neutrality',
        joints: [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE],
        idealAngle: 175,
        tolerance: 14,
        weight: 1.2,
        hintTooLow: 'Tuck your pelvis slightly and stand upright through your spine.',
        hintTooHigh: 'Lengthen your spine without arching your lower back.'
      },
      {
        id: 'right_hip_spine',
        label: 'Right Hip & Spine Neutrality',
        joints: [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE],
        idealAngle: 175,
        tolerance: 14,
        weight: 1.2,
        hintTooLow: 'Keep your torso stacked directly over your hips.',
        hintTooHigh: 'Maintain natural spine curves without leaning backwards.'
      },
      {
        id: 'shoulder_level',
        label: 'Shoulder Leveling',
        idealAngle: 0,
        tolerance: 8,
        weight: 0.9,
        hintTooLow: 'Keep both shoulders level and relaxed away from ears.',
        hintTooHigh: 'Avoid shrugging or dipping one shoulder.'
      }
    ]
  },
  {
    id: 'tree',
    name: 'Tree Pose',
    sanskritName: 'Vrikshasana',
    difficulty: 'Intermediate',
    category: 'Balance & Focus',
    targetHoldTime: 20,
    caloriesPerMin: 3.2,
    summary: 'A signature balancing asana that roots through the standing leg while expanding consciousness upward.',
    benefits: [
      'Develops physical and mental balance & equilibrium',
      'Strengthens calves, ankles, and spinal column',
      'Stretches groin, inner thighs, chest, and shoulders',
      'Improves concentration and proprioception'
    ],
    precautions: [
      'Never place the lifted foot directly on the standing knee joint',
      'Place foot either on inner calf or high on inner thigh',
      'Fix your gaze (Drishti) on an unmoving focal point'
    ],
    instructions: [
      'Shift your weight onto your standing foot, rooting through the heel and toes.',
      'Bend your opposite knee, turn the hip open, and place the sole against inner thigh or calf.',
      'Press the foot and standing leg firmly against one another.',
      'Bring hands together in prayer (Anjali Mudra) at heart center or extend arms skyward.',
      'Draw the navel in, broaden the chest, and breathe smoothly.'
    ],
    criteria: [
      {
        id: 'standing_leg',
        label: 'Standing Leg Rooting',
        idealAngle: 175,
        tolerance: 18,
        weight: 1.5,
        hintTooLow: 'Keep the standing leg firmly rooted and tall.',
        hintTooHigh: 'Maintain stable, calm rooting through your standing leg.'
      },
      {
        id: 'bent_leg',
        label: 'Lifted Knee Hip Opening',
        idealAngle: 50,
        tolerance: 25,
        weight: 1.2,
        hintTooLow: 'Draw your bent foot up onto your inner calf or thigh.',
        hintTooHigh: 'Rotate the knee open to the side to open your pelvis.'
      },
      {
        id: 'spine_balance',
        label: 'Spine Vertical Stability',
        idealAngle: 0,
        tolerance: 12,
        weight: 1.3,
        hintTooLow: 'Draw your core inward to keep torso centered; avoid leaning.',
        hintTooHigh: 'Stay upright through your central axis.'
      }
    ]
  },
  {
    id: 'warrior2',
    name: 'Warrior II',
    sanskritName: 'Virabhadrasana II',
    difficulty: 'Intermediate',
    category: 'Strength & Stamina',
    targetHoldTime: 25,
    caloriesPerMin: 4.8,
    summary: 'A fierce, expansive posture cultivating grounded power in the legs and boundless reach through the fingertips.',
    benefits: [
      'Strengthens legs, ankles, and core stability',
      'Stretches groins, chest, lungs, and shoulders',
      'Stimulates abdominal organs and builds stamina',
      'Relieves backaches and enhances circulation'
    ],
    precautions: [
      'Do not let front knee collapse inward; track knee over 2nd toe',
      'Keep front knee stacked over ankle, avoiding acute over-flexion',
      'Keep torso centered directly between both hips, not leaning forward'
    ],
    instructions: [
      'Take a wide stance (approx 3.5 - 4 feet apart).',
      'Turn front foot 90° out; back foot angled slightly inward (approx 15°).',
      'Bend front knee to ~90°, tracking over front ankle.',
      'Straighten and firmly anchor the back leg, pressing outer edge of foot into the mat.',
      'Extend arms parallel to the floor at shoulder height, palms down.',
      'Gaze calmly past your front middle finger.'
    ],
    criteria: [
      {
        id: 'front_knee',
        label: 'Front Knee 90° Lunge',
        idealAngle: 95,
        tolerance: 18,
        weight: 1.5,
        hintTooLow: 'Sink deeper into your front hip towards 90°.',
        hintTooHigh: 'Ease front knee forward slightly, but do not pass the toes.'
      },
      {
        id: 'back_leg',
        label: 'Back Leg Extension',
        idealAngle: 175,
        tolerance: 15,
        weight: 1.3,
        hintTooLow: 'Press through your back outer heel and straighten the back knee.',
        hintTooHigh: 'Keep back leg active and fully extended.'
      },
      {
        id: 'arms_horizontal',
        label: 'Arms Extended at Shoulder Height',
        idealAngle: 90,
        tolerance: 18,
        weight: 1.1,
        hintTooLow: 'Lift arms parallel to the floor at shoulder height.',
        hintTooHigh: 'Reach outward through both fingertips evenly.'
      },
      {
        id: 'torso_centered',
        label: 'Centered Torso Verticality',
        idealAngle: 0,
        tolerance: 14,
        weight: 1.2,
        hintTooLow: 'Center your ribcage between both hips; avoid leaning forward.',
        hintTooHigh: 'Maintain vertical spine neutrality.'
      }
    ]
  },
  {
    id: 'chair',
    name: 'Chair Pose',
    sanskritName: 'Utkatasana',
    difficulty: 'Intermediate',
    category: 'Lower Body & Core',
    targetHoldTime: 20,
    caloriesPerMin: 4.5,
    summary: 'Known as the "fierce pose", Utkatasana fires up the thighs, calves, and spinal muscles in a dynamic seated squat.',
    benefits: [
      'Strengthens ankles, calves, thighs, and spine',
      'Stretches Achilles tendons and shins',
      'Tones the shoulders, chest, and upper back',
      'Stimulates heart, diaphragm, and abdominal organs'
    ],
    precautions: [
      'Keep knees behind the tips of your toes to protect knee joints',
      'Draw the lower abdomen in to support the lumbar spine',
      'Keep feet firmly grounded, weight in the heels'
    ],
    instructions: [
      'Stand tall in Mountain Pose with feet together or hip-width apart.',
      'Inhale and raise your arms up alongside your ears, palms facing inward.',
      'Exhale and bend your knees as if sitting back into a chair.',
      'Shift weight into your heels so you could wiggle your toes.',
      'Keep chest lifted and shoulder blades pulled down the back.'
    ],
    criteria: [
      {
        id: 'knees_squat',
        label: 'Knee Flexion (Squat Depth)',
        idealAngle: 110,
        tolerance: 20,
        weight: 1.5,
        hintTooLow: 'Sink your hips back and down a little deeper.',
        hintTooHigh: 'Stay controlled in your squat depth.'
      },
      {
        id: 'hip_hinge',
        label: 'Hip Hinge & Spine Angle',
        idealAngle: 105,
        tolerance: 20,
        weight: 1.3,
        hintTooLow: 'Lift your chest up more to keep an open sternum.',
        hintTooHigh: 'Lean slightly forward from the hips to balance weight over heels.'
      },
      {
        id: 'arms_raised',
        label: 'Arms Reaching Along Ears',
        idealAngle: 155,
        tolerance: 25,
        weight: 1.1,
        hintTooLow: 'Reach your arms higher alongside your ears.',
        hintTooHigh: 'Keep arms energized while relaxing neck and traps.'
      }
    ]
  },
  {
    id: 'triangle',
    name: 'Triangle Pose',
    sanskritName: 'Trikonasana',
    difficulty: 'Intermediate',
    category: 'Lateral Stretch & Hamstrings',
    targetHoldTime: 20,
    caloriesPerMin: 4.0,
    summary: 'A classical standing posture that lengthens the spine, opens the chest and hips, and deepens hamstring flexibility.',
    benefits: [
      'Stretches and strengthens thighs, knees, and ankles',
      'Stretches hips, groins, hamstrings, and calves',
      'Expands chest and shoulders, increasing lung capacity',
      'Stimulates abdominal organs and aids digestion'
    ],
    precautions: [
      'Do not rest all your weight on your shin or knee joint',
      'Keep both sides of the torso equally long; avoid crunching the lower flank',
      'If neck is strained, look down towards the mat rather than up at top hand'
    ],
    instructions: [
      'Take a wide stance (3.5 to 4 feet apart). Turn front foot out 90°, back foot in 15°.',
      'Extend arms out parallel to floor. Reach front arm forward as far as possible.',
      'Hinge at front hip, bringing front hand down to shin, ankle, or floor.',
      'Extend top arm straight toward the ceiling in line with your shoulders.',
      'Rotate your chest open toward the ceiling and breathe deeply.'
    ],
    criteria: [
      {
        id: 'front_leg_straight',
        label: 'Front Leg Straightness',
        idealAngle: 175,
        tolerance: 16,
        weight: 1.4,
        hintTooLow: 'Keep your front leg comfortably extended with a soft micro-bend.',
        hintTooHigh: 'Do not lock or hyperextend the front knee joint.'
      },
      {
        id: 'arms_vertical_line',
        label: 'Arms Vertical Alignment (180°)',
        idealAngle: 175,
        tolerance: 22,
        weight: 1.3,
        hintTooLow: 'Reach your top arm straight up toward the sky.',
        hintTooHigh: 'Stack top shoulder directly above bottom shoulder.'
      },
      {
        id: 'torso_side_bend',
        label: 'Lateral Torso Extension',
        idealAngle: 90,
        tolerance: 20,
        weight: 1.2,
        hintTooLow: 'Lengthen through both sides of your waist; open your chest.',
        hintTooHigh: 'Avoid collapsing your ribcage downward.'
      }
    ]
  },
  {
    id: 'cobra',
    name: 'Cobra Pose',
    sanskritName: 'Bhujangasana',
    difficulty: 'Beginner',
    category: 'Prone Backbend',
    targetHoldTime: 15,
    caloriesPerMin: 3.5,
    summary: 'A gentle prone backbend that awakens the spine, opens the chest and heart, and relieves upper body tension.',
    benefits: [
      'Strengthens the entire spinal column',
      'Stretches chest, lungs, shoulders, and abdomen',
      'Firms the buttocks and helps relieve fatigue and stress',
      'Therapeutic for asthma and mild sciatica'
    ],
    precautions: [
      'Avoid crunching into the lower back; lift using back strength, not just pushing through hands',
      'Keep elbows softly bent and tucked close to the ribcage',
      'Press tops of feet firmly into the floor'
    ],
    instructions: [
      'Lie face down on the mat with legs extended, tops of feet pressing down.',
      'Place hands on floor under shoulders, hugging elbows close to your sides.',
      'Inhale and begin lifting your chest off the mat using back muscles.',
      'Keep pubic bone grounded and maintain a gentle curve along the entire spine.',
      'Keep neck long and gaze softly forward or slightly up.'
    ],
    criteria: [
      {
        id: 'spine_extension',
        label: 'Spine Extension & Chest Lift',
        idealAngle: 130,
        tolerance: 25,
        weight: 1.5,
        hintTooLow: 'Inhale and gently elevate your chest using your back muscles.',
        hintTooHigh: 'Do not over-arch into the lower back; keep spine smooth.'
      },
      {
        id: 'elbow_bend',
        label: 'Elbow Micro-bend (Tucked Arms)',
        idealAngle: 120,
        tolerance: 30,
        weight: 1.2,
        hintTooLow: 'Keep elbows hugged gently into your ribcage.',
        hintTooHigh: 'Avoid locking elbows; keep shoulders relaxed down from ears.'
      },
      {
        id: 'legs_grounded',
        label: 'Legs Extended & Grounded',
        idealAngle: 175,
        tolerance: 15,
        weight: 1.1,
        hintTooLow: 'Keep both legs extended straight along the mat.',
        hintTooHigh: 'Anchor the tops of your feet firmly.'
      }
    ]
  },
  {
    id: 'downward_dog',
    name: 'Downward-Facing Dog',
    sanskritName: 'Adho Mukha Svanasana',
    difficulty: 'Beginner',
    category: 'Inversion & Full Body',
    targetHoldTime: 25,
    caloriesPerMin: 4.2,
    summary: 'An iconic full-body rejuvenation pose forming an inverted "V", stretching the posterior chain and strengthening shoulders.',
    benefits: [
      'Energizes the body and relieves mild depression',
      'Stretches shoulders, hamstrings, calves, and hands',
      'Strengthens arms and legs',
      'Improves digestion and relieves headaches and fatigue'
    ],
    precautions: [
      'Do not collapse into the wrists; press through the base of fingers',
      'Bend knees slightly if hamstrings are tight to keep spine long',
      'Draw shoulder blades down the back toward tailbone'
    ],
    instructions: [
      'Come onto hands and knees in tabletop position.',
      'Spread fingers wide, press hands into the floor, and curl toes under.',
      'Exhale and lift knees off floor, sending hips up and back toward the sky.',
      'Form an inverted V-shape. Keep head relaxed between upper arms.',
      'Pedal or press heels toward the mat, lengthening through the spine.'
    ],
    criteria: [
      {
        id: 'hip_apex_angle',
        label: 'Inverted V Hip Hinge (~70°-90°)',
        idealAngle: 80,
        tolerance: 20,
        weight: 1.6,
        hintTooLow: 'Send your tailbone higher up and back into an inverted V shape.',
        hintTooHigh: 'Push hips back to take weight off your hands and wrists.'
      },
      {
        id: 'arms_spine_line',
        label: 'Arm-to-Spine Straight Line',
        idealAngle: 170,
        tolerance: 22,
        weight: 1.4,
        hintTooLow: 'Press the floor away to extend your spine in a continuous line.',
        hintTooHigh: 'Relax your neck between your upper arms.'
      },
      {
        id: 'legs_straightness',
        label: 'Legs Extension & Heel Reach',
        idealAngle: 165,
        tolerance: 22,
        weight: 1.2,
        hintTooLow: 'Gently extend knees; micro-bend is fine if hamstrings are tight.',
        hintTooHigh: 'Encourage heels down toward the mat.'
      }
    ]
  }
];

export const GENERAL_ALIGNMENT_TIPS = [
  'Inhale when expanding or lifting; exhale when grounding or deepening a bend.',
  'Maintain smooth, steady nasal breathing throughout every posture hold.',
  'Honor your body’s limits today: flexibility changes day by day.',
  'If you feel sharp, pinching, or joint pain, release the pose immediately.'
];
