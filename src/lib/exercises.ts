import { Exercise, WorkoutType } from '../types';

const DEFAULT_STRENGTH_CURVE = { stretch: 50, mid: 50, contracted: 50 };
const DEFAULT_CUES = [{ icon: '⚡', text: 'Maintain Form' }];

const RAW_EXERCISES = [
  // Warmup (15) — dynamic mobility & activation first, end-range stretch last
  {
    id: 'cat-cow',
    name: 'Cat-Cow',
    category: 'Warmup',
    primaryMuscles: ['Spine'],
    secondaryMuscles: ['Core', 'Shoulders'],
    targetMuscles: ['Erector Spinae', 'Rectus Abdominis'],
    description: 'Improves spinal mobility and core awareness.',
    formWarning: 'Move with your breath. Do not force the range.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🐈', text: 'Arch and Round' }],
    strengthCurve: { stretch: 50, mid: 0, contracted: 50 },
    keywords: ['warmup', 'spine', 'back', 'mobility', 'cat cow'],
    instructions: [
      'Kneel on all fours on a mat with wrists stacked directly beneath your shoulders and knees directly beneath your hips.',
      'Flow smoothly for 8 to 12 reps between arching your belly toward the floor with chest lifted (Cow) and rounding your upper back toward the ceiling (Cat).',
      'Inhale deeply as you lengthen into Cow, then exhale completely as you press the floor away into Cat.',
      'Avoid rushing through the reps or collapsing into your lower back rather than moving evenly through the mid-back.',
      'Use a folded mat under your knees if needed and keep the range gentle—aim for a light stretch, never sharp spinal pain.'
    ]
  },
  {
    id: 'hip-circles',
    name: 'Hip Circles',
    category: 'Warmup',
    primaryMuscles: ['Hips'],
    secondaryMuscles: ['Glutes'],
    targetMuscles: ['Hip Joint Capsule'],
    description: 'Lubricates the hip joints.',
    formWarning: 'Keep your torso as still as possible.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🔄', text: 'Large Circles' }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ['warmup', 'hips', 'mobility', 'circles'],
    instructions: [
      'Stand tall beside a wall or rack for light balance support and lift one knee up in front of you to hip height.',
      'Draw slow, large circles by opening the knee outward, sweeping it back, and returning to the centre for 8 to 10 circles each direction per leg.',
      'Breathe steadily and keep your core lightly braced so your pelvis and torso remain still.',
      'Avoid leaning your upper body sideways or twisting your lower back to fake extra hip range.',
      'Keep the circle within a smooth, pain-free hip joint path and shrink the circle if you feel pinching or clicking.'
    ]
  },
  {
    id: 'leg-swings',
    name: 'Leg Swings',
    category: 'Warmup',
    primaryMuscles: ['Hips'],
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    targetMuscles: ['Hip Flexors', 'Glutes', 'Hamstrings'],
    description: 'Dynamic stretch for the hip complex.',
    formWarning: 'Hold onto a stable surface for balance.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '⚖️', text: 'Maintain Balance' }],
    strengthCurve: { stretch: 50, mid: 50, contracted: 0 },
    keywords: ['warmup', 'legs', 'hips', 'mobility', 'leg swings'],
    instructions: [
      'Stand beside a rack or wall, hold it lightly with one hand for balance, and stand tall on your planted leg.',
      'Swing your free leg smoothly forward and backward for 12 to 15 controlled reps, then face the support and swing side to side before switching legs.',
      'Maintain a steady, relaxed breathing rhythm and keep your torso lightly braced so only the hip moves.',
      'Avoid twisting your lower back or kicking violently higher than your natural hamstring and hip flexibility allows.',
      'Build amplitude gradually over the first few swings, stopping short of any sharp pinching in the front of the hip.'
    ]
  },
  {
    id: 'ankle-circles',
    name: 'Ankle Circles',
    category: 'Warmup',
    primaryMuscles: ['Ankles'],
    secondaryMuscles: ['Calves'],
    targetMuscles: ['Ankle Joint'],
    description: 'Prepares the ankles for squats and lunges.',
    formWarning: 'Move through the full range of motion.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🔄', text: 'Full Range' }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ['warmup', 'ankles', 'mobility'],
    instructions: [
      'Sit or stand holding a wall for support and lift one foot clear of the floor with your shin relaxed.',
      'Draw large, deliberate circles from the ankle joint for 10 to 15 reps in each direction, then add 10 toe points and flexes before switching feet.',
      'Breathe naturally and keep your knee and upper leg relaxed while isolating the ankle.',
      'Avoid rotating your whole knee and hip instead of moving purely through the ankle joint.',
      'Move smoothly through your full comfortable range without forcing tight angles or pushing through sharp pain.'
    ]
  },
  {
    id: 'wrist-circles',
    name: 'Wrist Circles',
    category: 'Warmup',
    primaryMuscles: ['Wrists'],
    secondaryMuscles: ['Forearms'],
    targetMuscles: ['Wrist Flexors/Extensors'],
    description: 'Prepares the wrists for heavy pressing or pulling.',
    formWarning: 'Move gently through the full range.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🔄', text: 'Gentle Circles' }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ['warmup', 'wrists', 'mobility'],
    instructions: [
      'Stand or sit comfortably with elbows bent at your sides and clasp your hands gently together with fingers interlaced.',
      'Rotate both wrists through slow, full-range circles for 15 to 20 seconds in one direction, then reverse for a total of 60 seconds.',
      'Keep your shoulders relaxed and maintain calm, even breathing throughout the set.',
      'Avoid rushing through fast, jerky spins or keeping your forearms rigid instead of articulating the wrist joint fully.',
      'Move gently into mild stiffness without forcing end ranges, stopping if you notice sharp wrist or tendon pain.'
    ]
  },
  {
    id: 'arm-circles',
    name: 'Arm Circles',
    category: 'Warmup',
    primaryMuscles: ['Shoulders'],
    secondaryMuscles: [],
    targetMuscles: ['Deltoids', 'Rotator Cuff'],
    description: 'Dynamic movement to lubricate the shoulder joints.',
    formWarning: 'Keep movements controlled. Do not use excessive momentum.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🔄', text: 'Small to Large Circles' }],
    strengthCurve: { stretch: 33, mid: 33, contracted: 33 },
    keywords: ['warmup', 'shoulders', 'mobility', 'arm circles'],
    instructions: [
      'Stand tall with feet shoulder-width apart and extend both arms straight out to your sides at shoulder height with palms facing down.',
      'Draw small controlled forward circles for 10 to 15 seconds, gradually widening the circle radius, then reverse backward for the same time.',
      'Breathe steadily in through the nose and out through the mouth while keeping your ribs softly braced down.',
      'Avoid shrugging your shoulders up toward your ears or arching your lower back as the circles widen.',
      'Move within a comfortable, pain-free shoulder range and reduce the circle size immediately if you feel any pinching.'
    ]
  },
  {
    id: 'glute-bridges',
    name: 'Glute Bridges',
    category: 'Warmup',
    primaryMuscles: ['Glutes'],
    secondaryMuscles: ['Hamstrings', 'Core'],
    targetMuscles: ['Gluteus Maximus'],
    description: 'Activates the glutes and opens the hip flexors.',
    formWarning: 'Drive through your heels. Squeeze glutes at the top.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🍑', text: 'Squeeze Glutes' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['warmup', 'glutes', 'hips', 'activation'],
    instructions: [
      'Lie on your back on a mat with knees bent, feet flat at hip width, and heels positioned close enough to lightly brush with your fingertips.',
      'Drive through your heels to raise your hips until knees, hips, and shoulders form a straight line, hold for 1 to 2 seconds, then lower smoothly for 12 to 15 reps.',
      'Exhale as you squeeze your glutes to lift, keeping your lower ribs braced down, and inhale as you lower.',
      'Avoid hyperextending your lower back at the top by flaring your ribs instead of finishing the lockout with your glutes.',
      'Keep movements smooth and controlled, stopping if you feel cramping in the lower back or hamstrings.'
    ]
  },
  {
    id: 'bird-dog',
    name: 'Bird-Dog',
    category: 'Warmup',
    primaryMuscles: ['Core'],
    secondaryMuscles: ['Glutes', 'Shoulders'],
    targetMuscles: ['Transverse Abdominis', 'Erector Spinae'],
    description: 'Promotes core stability and spinal alignment.',
    formWarning: 'Keep hips square to the ground.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🐕', text: 'Opposite Arm/Leg' }],
    strengthCurve: { stretch: 0, mid: 100, contracted: 0 },
    keywords: ['warmup', 'core', 'stability', 'bird dog'],
    instructions: [
      'Start on all fours in a tabletop position with hands under shoulders, knees under hips, and spine neutral.',
      'Simultaneously reach one arm forward and extend the opposite leg straight back until level with your torso, hold 2 seconds, then return and alternate for 6 to 8 reps per side.',
      'Exhale smoothly as you extend out while keeping your core braced, then inhale as you return cleanly to tabletop.',
      'Avoid lifting your back leg too high and arching your lower back, or letting your hips rotate sideways.',
      'Keep your neck aligned with your spine and shorten the reach if you cannot maintain a steady, level pelvis.'
    ]
  },
  {
    id: 'scapular-pushups',
    name: 'Scapular Push-ups',
    category: 'Warmup',
    primaryMuscles: ['Shoulders'],
    secondaryMuscles: ['Chest', 'Core'],
    targetMuscles: ['Serratus Anterior', 'Trapezius'],
    description: 'Improves scapular stability and serratus activation.',
    formWarning: 'Do not bend your elbows. Move only through the shoulder blades.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🛡️', text: 'Move Shoulder Blades' }],
    strengthCurve: { stretch: 50, mid: 0, contracted: 50 },
    keywords: ['warmup', 'shoulders', 'scapula', 'stability'],
    instructions: [
      'Set up in a straight-arm high plank with hands stacked directly beneath shoulders, glutes lightly squeezed, and elbows locked straight.',
      'Let your chest sink smoothly downward as your shoulder blades pinch together, then press the floor away to spread them apart for 10 to 15 reps.',
      'Inhale as your shoulder blades glide together and exhale as you push through your palms to round the upper back slightly.',
      'Avoid bending your elbows or letting your lower back sag toward the floor between reps.',
      'Perform from your knees if wrist or core fatigue causes your hips to drop, and stop if you feel wrist or shoulder pain.'
    ]
  },
  {
    id: 'band-pull-aparts',
    name: 'Band Pull-Aparts',
    category: 'Warmup',
    primaryMuscles: ['Rear Delts'],
    secondaryMuscles: ['Traps', 'Upper Back'],
    targetMuscles: ['Rear Deltoid', 'Rhomboids', 'Trapezius'],
    description: 'Activates the posterior shoulders and upper back.',
    formWarning: 'Keep elbows slightly bent. Squeeze shoulder blades.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Resistance Band',
    cues: [{ icon: '↔️', text: 'Pull Band Apart' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['warmup', 'shoulders', 'back', 'activation', 'band'],
    instructions: [
      'Stand tall holding a light resistance band in front of you at chest height with straight arms and a shoulder-width overhand grip.',
      'Pull your hands outward horizontally until the band lightly touches your sternum and your shoulder blades squeeze together, then return smoothly for 12 to 15 reps.',
      'Exhale as you pull the band apart with your ribs braced down, and inhale on the controlled return.',
      'Avoid shrugging your traps upward or flaring your lower ribs forward to finish the pull.',
      'Choose a light band tension that allows smooth, pain-free rear-shoulder activation rather than jerky straining.'
    ]
  },
  {
    id: 'shoulder-dislocates',
    name: 'Shoulder Dislocates',
    category: 'Warmup',
    primaryMuscles: ['Shoulders'],
    secondaryMuscles: ['Chest', 'Upper Back'],
    targetMuscles: ['Deltoids', 'Pectoralis Major'],
    description: 'Improves shoulder range of motion.',
    formWarning: 'Use a wide grip. Do not force the movement.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'PVC Pipe or Band',
    cues: [{ icon: '🔄', text: 'Wide Grip Over Head' }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ['warmup', 'shoulders', 'mobility', 'pvc'],
    instructions: [
      'Hold a light PVC pipe or resistance band with a very wide overhand grip in front of your thighs and keep your elbows straight.',
      'Sweep the pipe slowly overhead and down behind your lower back, then reverse smoothly back to the front for 8 to 10 reps.',
      'Inhale as you raise the pipe overhead with your ribs braced down, and exhale as you complete the pass behind and back.',
      'Avoid bending your elbows or hunching your chest and lower back forward to clear tight shoulders.',
      'Never force a narrow grip—widen your hands as much as needed so the arc stays smooth and completely free of sharp shoulder pain.'
    ]
  },
  {
    id: 'bodyweight-squats',
    name: 'Bodyweight Squats',
    category: 'Warmup',
    primaryMuscles: ['Legs'],
    secondaryMuscles: ['Glutes'],
    targetMuscles: ['Quadriceps', 'Gluteus Maximus'],
    description: 'Warms up the lower body joints and muscles.',
    formWarning: 'Keep your chest up and weight on your mid-foot.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '🦵', text: 'Chest Up' }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ['warmup', 'legs', 'squats', 'bodyweight'],
    instructions: [
      'Stand with feet shoulder-width apart, toes turned slightly outward, and arms held forward or across your chest for counterbalance.',
      'Sit your hips back and down until your thighs reach at least parallel while keeping your torso tall, then stand smoothly for 12 to 15 reps.',
      'Inhale into your belly as you lower and exhale as you press through your mid-foot back to standing.',
      'Avoid letting your knees cave inward or allowing your heels to lift off the floor at the bottom.',
      'Only descend as deep as your ankle and hip mobility permit with a flat back, and pause if any joint feels sharp discomfort.'
    ]
  },
  {
    id: 'inchworms',
    name: 'Inchworms',
    category: 'Warmup',
    primaryMuscles: ['Full Body'],
    secondaryMuscles: ['Hamstrings', 'Shoulders', 'Core'],
    targetMuscles: ['Hamstrings', 'Rectus Abdominis'],
    description: 'Stretches the hamstrings while activating the core.',
    formWarning: 'Keep legs as straight as possible.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Full Body',
    difficulty: 'Intermediate',
    equipment: 'Bodyweight',
    cues: [{ icon: '🐛', text: 'Walk Hands Out' }],
    strengthCurve: { stretch: 100, mid: 50, contracted: 0 },
    keywords: ['warmup', 'hamstrings', 'core', 'mobility'],
    instructions: [
      'Stand tall with feet hip-width apart, hinge at the hips, and place both palms on the floor with as little knee bend as comfortable.',
      'Walk your hands forward into a strong plank, pause for 1 to 2 seconds with core tight, then walk your hands back to your feet and stand for 6 to 8 reps.',
      'Exhale as you fold into the hamstring stretch and keep breathing steadily with your core braced through the plank walk-out.',
      'Avoid letting your hips sag below shoulder level in the plank position or rushing past tight hamstrings.',
      'Bend your knees slightly if your hamstrings feel overly tight—aim for a mild stretch without pulling or lower-back strain.'
    ]
  },
  {
    id: 'worlds-greatest-stretch',
    name: "World's Greatest Stretch",
    category: 'Warmup',
    primaryMuscles: ['Full Body'],
    secondaryMuscles: ['Hips', 'Spine', 'Shoulders'],
    targetMuscles: ['Hip Flexors', 'Thoracic Spine', 'Hamstrings'],
    description: 'Comprehensive dynamic stretch for multiple joints.',
    formWarning: 'Take your time in each phase of the movement.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Bodyweight',
    cues: [{ icon: '🌍', text: 'Deep Lunge & Rotate' }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ['warmup', 'mobility', 'full body', 'stretch'],
    instructions: [
      'Step your right foot forward into a long lunge, plant your left hand flat on the floor inside it, and drop your right elbow toward your instep.',
      'Rotate your chest and reach your right arm up toward the ceiling, hold for a breath, then plant both hands and shift your hips back to straighten the front leg before switching sides for 4 to 6 reps each.',
      'Exhale deeply as you open into the thoracic twist and take a slow breath at the top before inhaling back to the floor.',
      'Avoid letting your back knee sag to the floor or twisting only your arm instead of rotating through the upper back.',
      'Move gently into each position, feeling a mild stretch rather than forcing depth or pushing through sharp groin or back pain.'
    ]
  },
  {
    id: 'dynamic-chest-stretch',
    name: 'Dynamic Chest Stretch',
    category: 'Warmup',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Shoulders'],
    targetMuscles: ['Pectoralis Major'],
    description: 'Dynamic stretch to open up the chest.',
    formWarning: 'Do not overstretch. Keep it bouncy and light.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    cues: [{ icon: '👐', text: 'Open Arms Wide' }],
    strengthCurve: { stretch: 100, mid: 0, contracted: 0 },
    keywords: ['warmup', 'chest', 'mobility', 'stretch'],
    instructions: [
      'Stand tall with feet hip-width apart and extend both arms straight forward at shoulder height with palms facing each other.',
      'Open your arms smoothly out to the sides until you feel a mild stretch across your chest, pause briefly, then hug back across your chest for 10 to 12 alternating reps.',
      'Inhale deeply as your chest opens wide and exhale as you cross your arms smoothly in front of you.',
      'Avoid whipping your arms violently backward or arching your lower back to exaggerate the stretch.',
      'Keep the movement controlled with zero bouncing at the end range—aim for a gentle pec stretch, never sharp anterior shoulder pain.'
    ]
  },
  // Chest (4) — heavy compound first, isolation last
  {
    id: 'bench-press',
    name: 'Barbell Bench Press',
    category: 'Chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts', 'Triceps'],
    muscleHeads: ['Mid/Lower Chest'],
    targetMuscles: ['Pectoralis Major', 'Triceps', 'Front Deltoid'],
    tags: ['Sternal Head', 'Horizontal Push', 'Compound', 'Best'],
    description: 'The foundational horizontal push for upper body mass.',
    formWarning: 'Maintain scapular retraction and a slight arch to protect the shoulder capsule.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    cues: [
      { icon: '🛡️', text: 'Lock Scapulae' },
      { icon: '📐', text: '45° Elbow Tuck' },
      { icon: '⚡', text: 'Explosive Concentric Force' }
    ],
    strengthCurve: { stretch: 90, mid: 60, contracted: 30 },
    skeletalOverlay: 'Shoulder Girdle',
    lastRotated: '2026-03-01T00:00:00Z',
    keywords: ['chest', 'pecs', 'pectoralis major', 'sternal head', 'push', 'horizontal push', 'barbell'],
    synonyms: ['Chest Press', 'Pecs', 'Flat Bench'],
    instructions: [
      'Lie flat on the bench with your eyes directly beneath the barbell, feet planted firmly on the floor, and shoulder blades pulled back and down into the pad. Grip the bar slightly wider than shoulder width with wrists stacked.',
      'Take a deep breath into your belly, brace your core, and press the bar off the hooks until your arms are locked above your mid-chest.',
      'Inhale as you lower the bar with control toward your lower sternum, keeping your elbows tucked at roughly 45 degrees from your torso. Pause lightly on the chest, then exhale as you press back to lockout.',
      'Avoid flaring your elbows straight out to 90 degrees or letting your shoulders roll forward off the bench, as both strain the front shoulder joint.',
      'Always use rack safety pins or a trusted spotter for heavy sets, keep your glutes on the bench, and stop or reduce weight if you feel sharp shoulder or wrist pain.'
    ]
  },
  {
    id: 'incline-db-press',
    name: 'Incline DB Press',
    category: 'Chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts', 'Triceps'],
    muscleHeads: ['Upper Chest'],
    targetMuscles: ['Upper Pectoralis Major'],
    description: 'Upper chest focus with dumbbells.',
    formWarning: 'Slow negative. Continuous time under tension.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Dumbbells',
    cues: [
      { icon: '📐', text: '45° Tuck' },
      { icon: '📉', text: 'Slow Negative' },
      { icon: '🔥', text: 'Continuous Tension' }
    ],
    strengthCurve: { stretch: 80, mid: 60, contracted: 40 },
    skeletalOverlay: 'Shoulder Girdle',
    lastRotated: '2026-03-20T00:00:00Z',
    keywords: ['chest', 'upper chest', 'pecs', 'clavicular head', 'incline', 'push', 'dumbbells'],
    instructions: [
      'Set an adjustable bench to a 30–45 degree incline, lift the dumbbells onto your thighs, and lean back with feet flat on the floor. Draw your shoulder blades back and hold the weights above your upper chest.',
      'Lower the dumbbells smoothly over a controlled 2–3 second descent until your upper arms drop slightly below parallel and you feel an upper-chest stretch, then press back up without clanking the weights together.',
      'Inhale steadily while lowering the dumbbells, keep a firm core brace at the bottom, and exhale smoothly as you press back toward the top.',
      'Avoid letting your elbows flare wide in line with your shoulders or bouncing rapidly out of the bottom, which shifts strain into the front delts.',
      'Choose a load you can control through the full range, keep your wrists stacked above your elbows, and lower the weights to your thighs before sitting up if you fatigue.'
    ]
  },
  {
    id: 'dips',
    name: 'Weighted Dips',
    category: 'Chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts'],
    muscleHeads: ['Lower Chest'],
    targetMuscles: ['Lower Pectoralis Major', 'Triceps Brachii'],
    description: 'Vertical push for chest and triceps.',
    formWarning: 'Lean forward for chest focus.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Dip Bars',
    cues: [{ icon: '🦅', text: 'Lean Forward' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ['chest', 'triceps', 'front delts', 'pecs', 'dips', 'push'],
    instructions: [
      'Attach a dip belt if using extra weight, grasp parallel dip bars firmly, and press up to straight arms with shoulders depressed away from your ears and torso angled 15–20 degrees forward.',
      'Lower your body slowly with elbows tracking slightly back until your upper arms reach parallel to the floor and your lower chest stretches gently, then press strongly back to straight arms.',
      'Inhale calmly and maintain a light core brace as you lower, then exhale smoothly as you press back up to lockout.',
      'Avoid dropping deeper than your shoulders comfortably allow, shrugging shoulders up into your neck, or kicking your legs for momentum.',
      'Master clean bodyweight dips before adding external weight, stop descent above any front-shoulder pinching, and step safely onto the bar supports if fatigue compromises posture.'
    ]
  },
  {
    id: 'cable-flyes-low-to-high',
    name: 'Cable Flyes (Low-to-High)',
    category: 'Chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts'],
    muscleHeads: ['Upper Chest'],
    targetMuscles: ['Upper Pectoralis Major'],
    description: 'Isolation for upper chest peak contraction.',
    formWarning: 'Maintain slight elbow bend. Squeeze at the top.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Cable Machine',
    cues: [{ icon: '✊', text: 'Peak Squeeze' }],
    strengthCurve: { stretch: 40, mid: 70, contracted: 100 },
    keywords: ['chest', 'upper chest', 'pecs', 'clavicular head', 'flyes', 'cable flyes'],
    instructions: [
      'Set both cables to the bottom pulley height, grasp one handle in each hand, and step forward into a sturdy staggered stance so your arms stretch gently behind your torso with a soft 15–20 degree elbow bend.',
      'Sweep both arms upward and inward in a wide hugging arc until your hands meet in front of your upper chest and collarbones, pause briefly to squeeze, then lower slowly along the same path.',
      'Exhale smoothly as you sweep the handles upward together, and inhale calmly as your arms open back into the stretch.',
      'Avoid turning the flye into a press by bending and straightening your elbows, or letting your shoulders roll forward at the bottom.',
      'Use a moderate weight that stays gentle on the front shoulder capsule at the bottom stretch, keep your torso steady, and reduce load if you feel sharp shoulder discomfort.'
    ]
  },
  // Back (5) — heavy compounds first, cables last
  {
    id: 'weighted-pullups',
    name: 'Weighted Pull-ups',
    category: 'Back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Abs'],
    muscleHeads: ['Lats'],
    targetMuscles: ['Latissimus Dorsi', 'Biceps', 'Rhomboids'],
    description: 'Vertical pull for back width and strength.',
    formWarning: 'Full range of motion. Chest to bar.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Advanced',
    equipment: 'Bodyweight + Weight',
    cues: [
      { icon: '🦅', text: 'Chest to Bar' },
      { icon: '⬇️', text: 'Depress Shoulders' },
      { icon: '✊', text: 'Full ROM' }
    ],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    skeletalOverlay: 'Shoulder Girdle',
    lastRotated: '2026-03-05T00:00:00Z',
    keywords: ['back', 'lats', 'latissimus dorsi', 'pull', 'vertical pull', 'width', 'pullups'],
    instructions: [
      'Secure a dip belt or hold a light dumbbell safely between your ankles, then grasp the overhead bar slightly wider than shoulder width with an overhand grip. Start from a controlled dead hang with core braced.',
      'Depress your shoulder blades away from your ears first, then drive your elbows down toward your ribs until your upper chest nears the bar before lowering smoothly back to full arm extension.',
      'Inhale and lightly brace your midsection at the bottom hang, exhale as you pull yourself up, and inhale smoothly as you descend under control.',
      'Avoid kipping with your legs, cutting reps short with half-bends, or letting your shoulders round forward near the bar.',
      'Build solid bodyweight pull-ups before adding load, use a stable step to mount and dismount safely, and stop or drop added weight if you feel sharp elbow or shoulder pain.'
    ]
  },
  {
    id: 'barbell-rows',
    name: 'Barbell Rows',
    category: 'Back',
    primaryMuscles: ['Lats', 'Upper Back'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    targetMuscles: ['Rhomboids', 'Trapezius', 'Latissimus Dorsi'],
    description: 'Horizontal pull for back thickness.',
    formWarning: 'Maintain flat back. Pull to upper waist.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    muscleHeads: ['Lats', 'Upper Back'],
    cues: [{ icon: '🚣', text: 'Pull to Waist' }],
    strengthCurve: { stretch: 40, mid: 80, contracted: 100 },
    keywords: ['back', 'lats', 'rhomboids', 'traps', 'thickness', 'rows', 'barbell rows'],
    instructions: [
      'Stand over the barbell with feet hip-to-shoulder width apart, grip slightly wider than your legs, and hinge at the hips with softly bent knees until your flat-backed torso sits roughly 30–45 degrees above horizontal.',
      'Row the barbell smoothly toward your lower chest or upper waist by driving your elbows backward and squeezing your shoulder blades together, then lower the bar under control to full arm extension.',
      'Inhale and brace your core firmly before each rep; exhale as you pull to your torso and maintain steady tension as you lower.',
      'Avoid jerking your torso upright with leg momentum on every rep or letting your upper and lower back round under excessive weight.',
      'Choose a weight you can lift cleanly without body swing, keep your neck neutral by looking about a metre ahead on the floor, and stop if lower-back fatigue overrides back tension.'
    ]
  },
  {
    id: 'single-arm-db-row',
    name: 'Single Arm DB Row',
    category: 'Back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    muscleHeads: ['Lats', 'Upper Back'],
    targetMuscles: ['Latissimus Dorsi', 'Rhomboids', 'Rear Deltoid'],
    description: 'Unilateral horizontal pull for back detail.',
    formWarning: 'Do not rotate torso. Pull elbow to hip.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Dumbbells',
    cues: [{ icon: '🏹', text: 'Elbow to Hip' }, { icon: '🚫', text: 'No Rotation' }],
    strengthCurve: { stretch: 60, mid: 80, contracted: 100 },
    keywords: ['back', 'lats', 'rows', 'unilateral', 'dumbbells'],
    instructions: [
      'Support one hand and knee on a flat bench with your back flat and parallel to the floor, holding a dumbbell in the free hand.',
      'Row the dumbbell in an arc back toward your hip until your upper arm aligns with your torso, then lower slowly to a controlled lat stretch.',
      'Exhale as you drive your elbow toward your hip and inhale as you lower the weight while keeping your core braced.',
      'Avoid twisting your torso upward to heave the dumbbell or shrugging your working shoulder toward your ear.',
      'Keep your lower back neutral and choose a weight that allows a clean pause at the top without jerking.'
    ]
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    category: 'Back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    targetMuscles: ['Latissimus Dorsi'],
    description: 'Vertical pull for width.',
    formWarning: 'Pull to upper chest.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Cable Machine',
    muscleHeads: ['Lats'],
    cues: [{ icon: '🦅', text: 'Chest Up' }],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    keywords: ['back', 'lats', 'latissimus dorsi', 'pull', 'vertical pull', 'width', 'pulldown'],
    instructions: [
      'Adjust the thigh pad snugly over your upper legs and take an overhand grip slightly wider than shoulder width. Sit upright with a subtle 10–15 degree lean back and arms extended overhead into a clean lat stretch.',
      'Pull your shoulder blades down away from your ears first, then drive your elbows straight down toward your hips until the bar nears your upper chest before controlling the bar back to full arm extension.',
      'Exhale smoothly as you draw the bar down toward your chest, and inhale steadily as you guide the bar back up to the stretch.',
      'Avoid swinging far backward into a row to yank heavy weight down, or pulling the bar behind your neck where shoulder stress rises.',
      'Use a pin weight you can return smoothly to the top without lifting off the pad, and reduce weight or stop if you feel sharp shoulder pinching.'
    ]
  },
  {
    id: 'cable-rows',
    name: 'Seated Cable Rows',
    category: 'Back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    targetMuscles: ['Latissimus Dorsi', 'Rhomboids'],
    description: 'Controlled horizontal pull.',
    formWarning: 'Keep torso upright. Squeeze shoulder blades.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Cable Machine',
    muscleHeads: ['Lats'],
    cues: [{ icon: '✊', text: 'Squeeze Blades' }],
    strengthCurve: { stretch: 40, mid: 80, contracted: 100 },
    keywords: ['back', 'lats', 'rhomboids', 'rows', 'cable rows', 'thickness'],
    instructions: [
      'Sit upright on the cable bench with feet braced against the footplates and knees slightly bent. Hold a V-bar or neutral handle and allow your arms to extend forward into a clean lat stretch with a flat lower back.',
      'Pull the handle smoothly toward your belly button by driving your elbows close past your ribs and squeezing your shoulder blades together, then return the handle forward under control.',
      'Exhale steadily as you pull the handle into your torso, and inhale calmly as you guide the weight stack forward.',
      'Avoid rocking far backward with your lower back to heave heavy stacks or shrugging your shoulders up into your ears at the finish.',
      'Select a pin weight that allows your torso to stay tall and steady throughout the set, and stop or lighten the load if you feel lower-back strain or sharp shoulder pain.'
    ]
  },
  // Legs (9) — knee/hip compounds first, unilateral/machine, isolations, calves last
  {
    id: 'squat',
    name: 'High Bar Back Squat',
    category: 'Legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Abs'],
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Adductors'],
    description: 'Fundamental lower body compound lift.',
    formWarning: 'Maintain neutral spine. Drive through mid-foot.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    muscleHeads: ['Inner Quad', 'Outer Quad'],
    cues: [{ icon: '🌪️', text: 'Screw Feet in' }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ['legs', 'quads', 'quadriceps', 'glutes', 'squats', 'compound'],
    instructions: [
      'Set the barbell in a rack at mid-chest height with safety arms positioned just below your deepest squat. Rest the bar evenly across your upper trapezius muscle shelf (not your neck), grip just outside your shoulders, and step into a shoulder-width stance with toes turned slightly out.',
      'Break at the hips and knees together to sit straight down between your heels until your thighs reach at least parallel to the floor, then drive evenly through your whole foot back to standing.',
      'Take a deep breath into your belly and brace your core 360 degrees before descending; hold that brace through the bottom turnaround and exhale once past the hardest part of the ascent.',
      'Avoid letting your knees cave inward, lifting your heels off the floor, or allowing your lower back to round under at the bottom.',
      'Never squat heavy without properly set rack safeties or capable spotters, reduce weight if your spine rounds or balance shifts, and stop immediately if you feel sharp knee, hip, or lower-back pain.'
    ]
  },
  {
    id: 'deadlift',
    name: 'Conventional Deadlift',
    category: 'Legs',
    primaryMuscles: ['Hamstrings'],
    secondaryMuscles: ['Glutes', 'Abs'],
    targetMuscles: ['Erector Spinae', 'Hamstrings', 'Gluteus Maximus'],
    description: 'The ultimate posterior chain lift.',
    formWarning: 'Flat back. Pull slack out of bar.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Advanced',
    equipment: 'Barbell',
    muscleHeads: ['Hamstrings', 'Lower Back'],
    cues: [{ icon: '🧱', text: 'Flat Back' }],
    strengthCurve: { stretch: 100, mid: 80, contracted: 40 },
    keywords: ['legs', 'back', 'hamstrings', 'glutes', 'erector spinae', 'deadlift', 'compound'],
    instructions: [
      'Stand with feet hip-width apart so the barbell sits directly over the middle of your feet. Hinge down to grip just outside your shins, bring your shins lightly to the bar, set your back flat, and pull the slack out until the plates click.',
      'Drive the floor away smoothly with your legs while keeping the bar close to your shins and thighs; once the bar clears your knees, push your hips forward to stand upright without leaning back, then lower by hinging hips back first.',
      'Take a deep belly breath and brace your midsection firmly at the bottom before pulling slack; hold your brace through the lift and exhale cleanly at lockout or once set down.',
      'Avoid yanking the bar off the floor with a rounded lower back, letting the barbell drift forward away from your legs, or hyperextending backward at the top.',
      'Use full-size standard plates or blocks so the bar starts at proper height, never turn your head sideways mid-rep, and stop or reduce weight immediately if your lower back rounds or aches sharply.'
    ]
  },
  {
    id: 'rdl',
    name: 'Romanian Deadlift',
    category: 'Legs',
    primaryMuscles: ['Hamstrings', 'Glutes'],
    secondaryMuscles: ['Lower Back', 'Traps', 'Forearms'],
    muscleHeads: ['Hamstrings'],
    targetMuscles: ['Hamstrings', 'Gluteus Maximus', 'Erector Spinae'],
    description: 'Hinge movement for posterior chain.',
    formWarning: 'Hinge at hips. Neutral cervical spine.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    cues: [
      { icon: '🍑', text: 'Hinge at Hips' },
      { icon: '📏', text: 'Neutral Cervical Spine' },
      { icon: '🧘', text: 'Feel the Stretch' }
    ],
    strengthCurve: { stretch: 100, mid: 50, contracted: 10 },
    skeletalOverlay: 'Spine Alignment',
    lastRotated: '2026-03-01T00:00:00Z',
    keywords: ['legs', 'hamstrings', 'biceps femoris', 'posterior chain', 'hinge', 'rdl'],
    instructions: [
      'Stand tall holding a barbell against your upper thighs with a shoulder-width overhand grip, feet hip-width apart, and a soft unlock in your knees. Pull your lats tight to keep the bar close to your legs.',
      'Push your hips straight backward rather than squatting down, gliding the bar smoothly down your thighs and shins until you feel a strong hamstring stretch just below knee level, then drive your hips forward to stand tall.',
      'Inhale deeply and brace your core before starting the hinge, maintain torso tension through the bottom pause, and exhale smoothly as you stand upright.',
      'Avoid letting the barbell drift forward away from your legs or rounding your lower back to chase extra depth beyond your hamstring mobility.',
      'Start with a moderate barbell weight to lock in your hip hinge, stop the descent as soon as your hips stop travelling back, and reduce weight or stop if you feel sharp lower-back pain.'
    ]
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    category: 'Legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Abs'],
    muscleHeads: ['Inner Quad', 'Outer Quad'],
    targetMuscles: ['Quadriceps', 'Gluteus Maximus'],
    description: 'Unilateral movement for leg mass and stability.',
    formWarning: 'Keep front knee aligned with toes. Maintain upright torso.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Advanced',
    equipment: 'Dumbbells',
    cues: [{ icon: '⚖️', text: 'Balance Core' }, { icon: '📐', text: 'Knee Alignment' }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 30 },
    keywords: ['legs', 'quads', 'glutes', 'unilateral', 'split squat'],
    instructions: [
      'Hold dumbbells at your sides and place the laces of your rear foot on a bench behind you, stepping the front foot out so your torso stays balanced.',
      'Lower your back knee straight down toward the floor until your front thigh reaches at least parallel, then drive through your whole front foot to stand.',
      'Inhale and brace your core before each descent, then exhale as you push back up through the top half of the rep.',
      'Avoid letting your front knee collapse inward or pushing primarily off your back leg instead of the working front leg.',
      'Use a bench height around knee level or lower, and hold onto a rack for balance or lighten the dumbbells if stability breaks down.'
    ]
  },
  {
    id: 'hack-squat',
    name: 'Hack Squat',
    category: 'Legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: ['Glutes'],
    targetMuscles: ['Quadriceps'],
    description: 'Machine squat for quad isolation.',
    formWarning: 'Full depth. Keep back against pad.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Intermediate',
    equipment: 'Hack Squat Machine',
    muscleHeads: ['Outer Quad'],
    cues: [{ icon: '🧱', text: 'Back Flat' }],
    strengthCurve: { stretch: 100, mid: 70, contracted: 20 },
    keywords: ['legs', 'quads', 'quadriceps', 'glutes', 'hack squat', 'machine'],
    instructions: [
      'Stand on the footplate with feet shoulder-width apart and positioned mid-to-low for knee flexion, pressing your head, upper back, and lower back flat against the backrest before releasing the safety handles.',
      'Lower the sled slowly until your thighs pass parallel or reach your deepest comfortable knee and ankle range without lifting your heels, then press evenly through your mid-foot back up without snapping your knees.',
      'Inhale deeply and brace your core before bending your knees, hold tension through the bottom turnaround, and exhale smoothly as you drive upward.',
      'Avoid letting your lower back peel off the pad at the bottom, letting your knees collapse inward, or letting your heels rise off the platform.',
      'Verify the machine safety stops are set before starting, keep loads within full bottom control, and stop immediately if you feel sharp knee or lower-back pain.'
    ]
  },
  {
    id: 'leg-extensions',
    name: 'Leg Extensions',
    category: 'Legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: [],
    muscleHeads: ['Outer Quad'],
    targetMuscles: ['Quadriceps'],
    description: 'Isolation for quad definition.',
    formWarning: '15-20 Reps. Extreme metabolic burn.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Leg Extension Machine',
    cues: [
      { icon: '✊', text: 'Peak Squeeze' },
      { icon: '🔥', text: 'Extreme Burn' },
      { icon: '🔢', text: '15-20 Reps' }
    ],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    skeletalOverlay: 'None',
    lastRotated: '2026-03-25T00:00:00Z',
    keywords: ['legs', 'quads', 'quadriceps', 'vastus lateralis', 'isolation', 'extensions'],
    synonyms: ['Teardrop', 'VMO', 'Vastus Medialis'],
    instructions: [
      'Adjust the backrest so your knees align cleanly with the machine pivot axis, and set the shin pad just above your ankles rather than on your feet. Grip the side handles to anchor your hips in the seat.',
      'Extend both knees smoothly until your legs are straight, pause for a full second to squeeze your quadriceps at the top, then lower the pad over a slow 2–3 second descent without letting the stack slam.',
      'Exhale steadily as you extend your legs into the top squeeze, and inhale calmly as you lower the shin pad back down.',
      'Avoid swinging your torso backward to heave heavy stacks or letting your glutes lift off the seat during the top half of the rep.',
      'Move smoothly without snapping your knees into hard lockout, start with light-to-moderate weight if your knees are sensitive, and reduce load or stop if you feel sharp kneecap pain.'
    ]
  },
  {
    id: 'leg-curls',
    name: 'Seated Leg Curls',
    category: 'Legs',
    primaryMuscles: ['Hamstrings'],
    secondaryMuscles: ['Calves'],
    targetMuscles: ['Hamstrings'],
    description: 'Isolation for hamstring mass.',
    formWarning: 'Do not lift hips off seat.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Leg Curl Machine',
    muscleHeads: ['Hamstrings'],
    cues: [{ icon: '🧱', text: 'Hips Down' }],
    strengthCurve: { stretch: 30, mid: 70, contracted: 100 },
    keywords: ['legs', 'hamstrings', 'isolation', 'leg curls'],
    instructions: [
      'Adjust the backrest so your knees match the machine pivot axis, position the lower roller pad just above your heels, and lock the lap pad snugly over your thighs while gripping the side handles.',
      'Curl your heels smoothly downward and back until the pad reaches under the seat, pause briefly to squeeze your hamstrings, then return over a controlled 2–3 second rise into a full knee stretch.',
      'Exhale smoothly as you flex your knees downward against the resistance, and inhale calmly as you control the upward return.',
      'Avoid letting your hips lift off the seat or leaving the thigh pad loose enough that your pelvis tilts to assist the pull.',
      'Build load gradually rather than jerking into the first rep, stop if you notice hamstring cramping or sharp pain behind the knee, and avoid snapping knees into hyperextension at the top.'
    ]
  },
  {
    id: 'standing-calf-raise',
    name: 'Standing Calf Raise',
    category: 'Legs',
    primaryMuscles: ['Calves'],
    secondaryMuscles: [],
    targetMuscles: ['Gastrocnemius'],
    description: 'Heavy calf isolation.',
    formWarning: 'Full stretch at bottom. Peak contraction.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Calf Machine',
    muscleHeads: ['Calves'],
    cues: [{ icon: '🧘', text: 'Deep Stretch' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 80 },
    keywords: ['legs', 'calves', 'gastrocnemius', 'isolation', 'calf raise'],
    instructions: [
      'Step onto the platform with the balls of your feet securely planted and heels hanging free, tucking your shoulders snugly beneath the machine pads with straight knees (a tiny soft unlock) and braced core.',
      'Lower your heels slowly over 2–3 seconds into a deep calf stretch, pause for 1–2 seconds at the bottom to remove bounce, then drive up onto your toes as high as possible for a crisp top squeeze.',
      'Inhale calmly as you lower into the deep bottom stretch, pause silently for a beat, and exhale as you press up onto your toes.',
      'Avoid bouncing rapidly out of the bottom using Achilles tendon recoil or cutting the top contraction short.',
      'Keep your ankles aligned without rolling onto the outer edges of your feet, progress load gradually so tendons adapt, and stop if you notice sharp Achilles or foot-arch pain.'
    ]
  },
  {
    id: 'seated-calf-raise',
    name: 'Seated Calf Raise',
    category: 'Legs',
    primaryMuscles: ['Calves'],
    secondaryMuscles: [],
    targetMuscles: ['Soleus'],
    description: 'Isolation for lower calf.',
    formWarning: 'Full range of motion.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Beginner',
    equipment: 'Seated Calf Machine',
    muscleHeads: ['Lower Calves'],
    cues: [{ icon: '🧘', text: 'Deep Stretch' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 80 },
    keywords: ['legs', 'calves', 'soleus', 'isolation', 'calf raise'],
    instructions: [
      'Sit upright on the calf machine with the balls of your feet centred on the footplate and the pad adjusted snugly just above your knees, then release the safety catch.',
      'Lower your heels slowly into a full soleus stretch, pause for a beat at the bottom without bouncing, then drive through the balls of your feet as high as possible and hold the peak squeeze briefly.',
      'Inhale calmly as you lower into the deep stretch, and exhale smoothly as you press upward to peak contraction.',
      'Avoid bouncing swiftly through half-reps or leaning back with your torso to rock the weight upward.',
      'Always lock the safety latch securely before stepping out, keep ankles tracking straight without rolling outward, and stop if you notice sharp Achilles pain.'
    ]
  },
  // Shoulders (4) — barbell compound first, isolations/accessories after
  {
    id: 'overhead-press',
    name: 'Overhead Barbell Press',
    category: 'Shoulders',
    primaryMuscles: ['Front Delts'],
    secondaryMuscles: ['Triceps', 'Abs'],
    targetMuscles: ['Front Deltoid', 'Triceps', 'Upper Trapezius'],
    description: 'Strict press for shoulder power.',
    formWarning: 'Brace core. Do not arch lower back.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    muscleHeads: ['Front Shoulder'],
    cues: [{ icon: '🧱', text: 'Brace Core' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 40 },
    skeletalOverlay: 'Shoulder Girdle' as const,
    keywords: ['shoulders', 'delts', 'front delts', 'anterior deltoid', 'press', 'overhead press', 'ohp'],
    synonyms: ['Shoulder Press', 'Military Press', 'Strict Press'],
    instructions: [
      'Rack the barbell at upper-chest height, take a grip just outside shoulder width with vertical forearms, and rest the bar across your front delts. Step back into a shoulder-width stance with glutes and thighs squeezed tight.',
      'Tuck your chin slightly back to clear a straight vertical path, press the barbell overhead, and push your head subtly forward once it clears your forehead to lock out over your mid-foot before lowering smoothly to the chest.',
      'Take a deep diaphragmatic breath and brace your core and glutes firmly before pressing; exhale near lockout or at the chest, then reset your breath.',
      'Avoid leaning far back and overarching your lower back into a standing incline press, or pressing the bar forward in a loop around your face.',
      'Set rack safety catches when available, keep wrists stacked rather than bent far backward, and reduce weight immediately if you feel lower-back pinching or sharp shoulder discomfort.'
    ]
  },
  {
    id: 'lateral-raise',
    name: 'Lateral Raise',
    category: 'Shoulders',
    primaryMuscles: ['Lateral Delts'],
    secondaryMuscles: ['Traps'],
    targetMuscles: ['Lateral Deltoid'],
    description: 'Isolation for side delts.',
    formWarning: 'Lead with elbows. Do not shrug.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    muscleHeads: ['Side Shoulder'],
    tags: ['Middle Shoulder', 'Lateral Deltoid', 'Isolation', 'Width', 'Best'],
    cues: [{ icon: '🦅', text: 'Lead with Elbows' }],
    strengthCurve: { stretch: 10, mid: 60, contracted: 100 },
    keywords: ['shoulders', 'delts', 'lateral delts', 'middle deltoid', 'isolation', 'width'],
    synonyms: ['Middle Shoulder', 'Side Delts', 'Lateral Deltoid'],
    instructions: [
      'Stand upright with feet hip-width apart holding dumbbells lightly beside your hips with a gentle 10–15 degree elbow bend and shoulder blades relaxed down away from your ears.',
      'Raise both dumbbells out to the sides along a slightly forward angle (roughly 30 degrees ahead of your torso) until arms reach shoulder height, leading with your elbows, then lower over 2–3 seconds.',
      'Exhale smoothly as you lift the dumbbells up to shoulder level, and inhale calmly as you control them back down beside your thighs.',
      'Avoid shrugging your upper traps toward your ears, flicking your wrists above your elbows, or swinging your torso for momentum.',
      'Prioritise strict control with lighter dumbbells over heavy weight, keep hands level with or slightly below elbows at the top, and stop or reduce load if you feel sharp shoulder pinching.'
    ]
  },
  {
    id: 'face-pulls',
    name: 'Face Pulls',
    category: 'Shoulders',
    primaryMuscles: ['Rear Delts'],
    secondaryMuscles: ['Traps'],
    targetMuscles: ['Rear Deltoid', 'Trapezius'],
    description: 'Isolation for rear delts and posture.',
    formWarning: 'Pull to forehead. Squeeze rear delts.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Cable Machine',
    muscleHeads: ['Rear Shoulder'],
    cues: [{ icon: '✊', text: 'Squeeze Rear' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['shoulders', 'rear delts', 'posterior deltoid', 'traps', 'face pulls', 'isolation'],
    instructions: [
      'Set a cable pulley to face height with a rope attachment, hold the ends with thumbs pointing back toward you, and step back into a balanced staggered stance until your arms extend forward under tension.',
      'Pull the middle of the rope toward your forehead while spreading the handles apart and rotating your knuckles backward to squeeze your rear delts and upper back, then return smoothly under control.',
      'Exhale steadily as you pull the rope back and rotate your shoulders, and inhale calmly as your arms extend forward.',
      'Avoid leaning backward to pull with your lower back, or rowing the rope down toward your chest instead of up near eye level.',
      'Choose a light-to-moderate load that allows smooth shoulder rotation without jerking, keep your lower ribs tucked down, and stop if you feel sharp shoulder-joint pinching.'
    ]
  },
  {
    id: 'db-shrugs',
    name: 'Dumbbell Shrugs',
    category: 'Shoulders',
    primaryMuscles: ['Traps'],
    secondaryMuscles: ['Shoulders'],
    targetMuscles: ['Upper Trapezius'],
    description: 'Isolation for upper traps.',
    formWarning: 'Do not roll shoulders. Straight up and down.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    muscleHeads: ['Upper Traps'],
    cues: [{ icon: '🦒', text: 'Straight Up' }],
    strengthCurve: { stretch: 60, mid: 80, contracted: 100 },
    keywords: ['shoulders', 'traps', 'upper trapezius', 'shrugs', 'isolation'],
    instructions: [
      'Stand tall with feet shoulder-width apart holding dumbbells beside your thighs with palms facing inward, core braced, knees soft, and arms completely straight.',
      'Elevate your shoulders straight up toward your ears as high as possible, pause for a full second to squeeze your upper traps, then lower slowly into a full bottom stretch.',
      'Exhale or hold a light torso brace as you shrug upward, and inhale smoothly as you lower the dumbbells back down.',
      'Avoid rolling your shoulders in circles, bending your elbows to pull the weights up, or jutting your chin forward.',
      'Use lifting straps if grip limits your traps on heavier sets, avoid jerking upward with hip momentum, and stop if you feel sharp neck or upper-spine discomfort.'
    ]
  },
  // Arms (7) — compound first, free-weight curls/extensions, cable isolations last
  {
    id: 'close-grip-bench',
    name: 'Close Grip Bench Press',
    category: 'Arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: ['Chest', 'Front Delts'],
    muscleHeads: ['Inner Triceps', 'Outer Triceps'],
    targetMuscles: ['Triceps Brachii', 'Pectoralis Major'],
    description: 'Heavy horizontal push focusing on triceps mass.',
    formWarning: 'Keep elbows tucked. Do not go too narrow to protect wrists.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Barbell',
    cues: [{ icon: '📐', text: 'Elbows Tucked' }, { icon: '🧱', text: 'Brace Core' }],
    strengthCurve: { stretch: 80, mid: 60, contracted: 40 },
    keywords: ['arms', 'triceps', 'push', 'bench press', 'close grip'],
    instructions: [
      'Lie on a flat bench with safety pins set, plant your feet firmly, and grip the barbell at roughly shoulder width with stacked wrists.',
      'Unrack over your chest, lower the bar with elbows tucked at about 30 degrees to touch your lower sternum, then press straight back up.',
      'Inhale and brace your core before descending, hold your brace through the bottom, and exhale smoothly past the sticking point.',
      'Avoid placing your hands too close together, which forces excessive wrist bend and shoulder internal rotation.',
      'Use safety arms or a reliable spotter on heavy sets, and reduce the weight immediately if you feel wrist or elbow joint strain.'
    ]
  },
  {
    id: 'heavy-barbell-curls',
    name: 'Heavy Barbell Curls',
    category: 'Arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    targetMuscles: ['Biceps Brachii'],
    description: 'Strict curls for bicep strength.',
    formWarning: 'No swinging. Full extension.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Barbell',
    muscleHeads: ['Biceps'],
    cues: [{ icon: '🚫', text: 'No Swinging' }],
    strengthCurve: { stretch: 20, mid: 100, contracted: 80 },
    keywords: ['arms', 'biceps', 'biceps brachii', 'curls', 'barbell curls'],
    instructions: [
      'Stand upright with feet shoulder-width apart, gripping a straight barbell (or EZ-bar if kinder on your wrists) at shoulder width with palms facing forward. Pin your upper arms close beside your ribs.',
      'Curl the barbell upward in a controlled arc toward your upper chest without shifting your elbows forward, pause briefly, and lower over a steady 2-second descent to near-full arm extension.',
      'Exhale smoothly as you curl the barbell upward, and inhale steadily as you lower it back down to your thighs.',
      'Avoid swinging your hips forward, leaning far backward, or thrusting your elbows ahead to heave weight your biceps cannot control.',
      'Select a load you can curl with an upright, steady torso, keep wrists neutral rather than cocked back, and lighten the weight if you feel sharp pain in the inner elbows or forearms.'
    ]
  },
  {
    id: 'skullcrushers',
    name: 'EZ-Bar Skullcrushers',
    category: 'Arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: ['Forearms'],
    targetMuscles: ['Triceps Brachii'],
    description: 'Isolation for tricep power.',
    formWarning: 'Keep elbows fixed. Lower to forehead.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'EZ-Bar',
    muscleHeads: ['Inner Triceps'],
    cues: [{ icon: '🧱', text: 'Fixed Elbows' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ['arms', 'triceps', 'triceps brachii', 'skullcrushers', 'isolation'],
    instructions: [
      'Lie flat on a bench holding an EZ-bar on the angled inner grips with feet planted on the floor, shoulder blades tucked back, and arms extended slightly angled back behind vertical to maintain tension.',
      'Keeping your upper arms stationary, bend only at the elbows to lower the bar smoothly just past your forehead or hairline until forearms meet biceps, then press back to straight arms along the same arc.',
      'Inhale calmly as you lower the EZ-bar behind your head, and exhale forcefully as you extend your elbows back to the top.',
      'Avoid flaring your elbows wide out to the sides or swinging your upper arms back and forth like a pullover.',
      'Lower the bar slightly past the crown of your head rather than over your nose, increase load gradually so elbow tendons adapt, and stop if you feel sharp elbow-joint pain.'
    ]
  },
  {
    id: 'preacher-curl',
    name: 'Preacher Curls',
    category: 'Arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: [],
    muscleHeads: ['Inner Biceps'],
    targetMuscles: ['Biceps Brachii'],
    description: 'Isolation for bicep peak and short head.',
    formWarning: 'Full extension at the bottom. Do not bounce.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Preacher Bench',
    cues: [{ icon: '🧘', text: 'Full Extension' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ['arms', 'biceps', 'biceps brachii', 'short head', 'peak', 'preacher curls'],
    instructions: [
      'Adjust the preacher bench seat so your armpits rest comfortably over the top edge and grip an EZ-bar or dumbbell underhand.',
      'Lower the weight slowly until your elbows are nearly straight for a full stretch, then curl smoothly back up without lifting your elbows off the pad.',
      'Inhale during the controlled lowering phase and exhale as you curl upward, bracing your torso gently against the bench.',
      'Avoid bouncing out of the bottom or snapping into full elbow lock-out under heavy load.',
      'Keep your wrists neutral and use a manageable weight so you do not strain the distal biceps tendon; stop if you feel sharp pain.'
    ]
  },
  {
    id: 'overhead-cable-extension',
    name: 'Overhead Cable Extension',
    category: 'Arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    muscleHeads: ['Inner Triceps'],
    targetMuscles: ['Triceps Brachii (Long Head)'],
    description: 'Isolation for the long head of the triceps in the stretched position.',
    formWarning: 'Maintain a stable torso. Do not arch lower back.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Intermediate',
    equipment: 'Cable Machine',
    cues: [{ icon: '🧘', text: 'Deep Stretch' }, { icon: '🧱', text: 'Stable Core' }],
    strengthCurve: { stretch: 100, mid: 60, contracted: 20 },
    keywords: ['arms', 'triceps', 'long head', 'overhead', 'cable', 'isolation'],
    instructions: [
      'Set a rope on a low-to-mid pulley, face away in a staggered stance, and bring your hands behind your head with elbows pointing forward and up.',
      'Extend your elbows smoothly to press the rope overhead until your arms are nearly straight, then bend slowly for a deep triceps stretch behind your head.',
      'Exhale during the overhead extension and inhale as you lower into the stretch while keeping your ribs down and core braced.',
      'Avoid flaring your ribs and overarching your lower back as the weight pulls your arms backward.',
      'Start with a moderate cable weight to protect the shoulder and elbow joints, and keep your neck neutral throughout.'
    ]
  },
  {
    id: 'hammer-curl',
    name: 'Hammer Curls',
    category: 'Arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    targetMuscles: ['Brachialis', 'Brachioradialis'],
    description: 'Neutral grip for brachialis thickness.',
    formWarning: 'Keep elbows fixed at sides.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    muscleHeads: ['Side Biceps', 'Forearm'],
    cues: [{ icon: '🔨', text: 'Neutral Grip' }],
    strengthCurve: { stretch: 30, mid: 100, contracted: 70 },
    keywords: ['arms', 'biceps', 'brachialis', 'brachioradialis', 'forearms', 'hammer curls'],
    instructions: [
      'Stand tall holding a dumbbell in each hand at your sides with a neutral palms-facing-in grip and your elbows tucked close to your torso.',
      'Curl the weights up toward your shoulders while keeping your palms facing inward, pause briefly, then lower under control to full extension.',
      'Exhale as you curl the dumbbells upward and inhale as you lower them, keeping your core lightly braced.',
      'Avoid swinging your hips or letting your elbows drift backward to heave heavier dumbbells up.',
      'Keep your wrists straight throughout and lower the load if your shoulders roll forward or your grip fatigues prematurely.'
    ]
  },
  {
    id: 'rope-pushdowns',
    name: 'Rope Pushdowns',
    category: 'Arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    muscleHeads: ['Outer Triceps'],
    targetMuscles: ['Triceps Brachii'],
    description: 'Isolation for tricep lateral head.',
    formWarning: 'Spread the rope at the bottom.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Upper',
    difficulty: 'Beginner',
    equipment: 'Cable Machine',
    cues: [{ icon: '↔️', text: 'Spread Rope' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['arms', 'triceps', 'triceps brachii', 'lateral head', 'pushdowns', 'cable pushdowns'],
    instructions: [
      'Attach a rope to a high cable pulley, hold the ends with a neutral grip, and tuck your elbows close to your ribs with a slight forward lean.',
      'Press the rope downward until your arms straighten, parting the ends slightly at the bottom, then control the return until forearms pass parallel.',
      'Exhale as you extend the elbows downward and inhale on the controlled return while keeping your ribs braced.',
      'Avoid letting your elbows flare forward or drift upward during the lowering phase, which turns the set into a shoulder press-down.',
      'Select a weight you can control cleanly without rounding your shoulders or leaning your bodyweight onto the rope.'
    ]
  },
  // Core (3) — dynamic/loaded before isometric finisher
  {
    id: 'hanging-leg-raises',
    name: 'Hanging Leg Raises',
    category: 'Core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Hips', 'Obliques'],
    targetMuscles: ['Rectus Abdominis'],
    description: 'Advanced core isolation.',
    formWarning: 'Avoid swinging. Control the descent.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Advanced',
    equipment: 'Pull-up Bar',
    muscleHeads: ['Abs'],
    cues: [{ icon: '🚫', text: 'No Swinging' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['core', 'abs', 'rectus abdominis', 'hanging', 'leg raises'],
    instructions: [
      'Grip an overhead pull-up bar slightly wider than shoulder width (or use hanging arm straps if grip tires first), hanging steadily with shoulders gently depressed and legs straight.',
      'Curl your pelvis upward to flex your lower spine and lift your legs smoothly as high as comfortable toward the bar, then lower them slowly over 2–3 seconds without swinging.',
      'Exhale steadily as you tilt your pelvis and curl your legs upward, and inhale calmly as you lower back to a quiet hang.',
      'Avoid swinging your body back and forth with leg momentum or stopping at 90 degrees with a rigid lower back so only the hip flexors work.',
      'Bend your knees initially if hip flexors take over or your back arches, use straps or chalk if hands slip, and stop if you feel lower-back pinching or shoulder discomfort.'
    ]
  },
  {
    id: 'cable-crunch',
    name: 'Cable Crunches',
    category: 'Core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Obliques'],
    muscleHeads: ['Abs'],
    targetMuscles: ['Rectus Abdominis'],
    description: 'Weighted isolation for ab thickness.',
    formWarning: 'Crunch with your abs, not your hips. Exhale at the bottom.',
    type: 'Metabolic Stress' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Intermediate',
    equipment: 'Cable Machine',
    cues: [{ icon: '🐚', text: 'Curl Spine' }, { icon: '💨', text: 'Exhale on Squeeze' }],
    strengthCurve: { stretch: 20, mid: 60, contracted: 100 },
    keywords: ['core', 'abs', 'rectus abdominis', 'weighted abs', 'cable crunch'],
    instructions: [
      'Attach a rope to a high pulley, kneel facing the stack with hips stacked above knees, and hold the rope ends beside your temples.',
      'Flex your spine downward by curling your ribs toward your pelvis without sitting your hips back, pause for a tight contraction, then return slowly.',
      'Exhale forcefully as you crunch down to empty your lungs and maximise abdominal contraction, then inhale as you extend back up.',
      'Avoid hinging at the hips and pulling with your arms instead of flexing through the thoracic and lumbar spine.',
      'Use a controlled cable load you can curl smoothly without yanking your neck forward or straining your lower back.'
    ]
  },
  {
    id: 'weighted-plank',
    name: 'Weighted Plank',
    category: 'Core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Glutes', 'Shoulders'],
    targetMuscles: ['Rectus Abdominis', 'Obliques'],
    description: 'Isometric core stability.',
    formWarning: 'Maintain hollow body position. Do not sag hips.',
    type: 'Mechanical Tension' as WorkoutType,
    splitCategory: 'Lower',
    difficulty: 'Intermediate',
    equipment: 'Weight Plate',
    muscleHeads: ['Abs'],
    cues: [{ icon: '🧱', text: 'Hollow Body' }],
    strengthCurve: { stretch: 0, mid: 100, contracted: 0 },
    keywords: ['core', 'abs', 'rectus abdominis', 'stability', 'plank'],
    instructions: [
      'Have a partner place a flat weight plate gently across your mid-to-upper back (or train unweighted if alone), then set into a forearm plank with elbows directly under shoulders and body forming a straight line.',
      'Tuck your pelvis slightly under, squeeze your glutes and thighs, and pull your elbows subtly toward your toes without moving them to hold a rigid hollow-body plank for your target time.',
      'Take steady, controlled breaths behind a tight abdominal brace, exhaling smoothly without dropping your ribcage or letting your belly sag.',
      'Avoid letting your hips sink toward the floor, piking your glutes high into the air, or craning your neck upward.',
      'Build a solid 45–60 second bodyweight plank before adding plates, use a weight that stays stable, and end the set immediately if your lower back starts to arch or ache.'
    ]
  },
];

export const EXERCISES: Exercise[] = RAW_EXERCISES.map(ex => ({
  ...ex,
  primaryMuscles: ex.primaryMuscles || [],
  secondaryMuscles: ex.secondaryMuscles || [],
  difficulty: ex.difficulty || 'Intermediate',
  equipment: ex.equipment || 'None',
  cues: ex.cues || DEFAULT_CUES,
  strengthCurve: ex.strengthCurve || DEFAULT_STRENGTH_CURVE
})) as Exercise[];

export const CANONICAL_CATEGORY_ORDER = [
  'Warmup',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
] as const;

const HEAVY_COMPOUND_IDS = new Set([
  'squat',
  'deadlift',
  'bench-press',
  'barbell-rows',
  'weighted-pullups',
  'overhead-press',
  'rdl',
]);

const SECONDARY_COMPOUND_IDS = new Set([
  'incline-db-press',
  'dips',
  'single-arm-db-row',
  'lat-pulldown',
  'cable-rows',
  'bulgarian-split-squat',
  'hack-squat',
  'close-grip-bench',
]);

const LOWER_SECONDARY_COMPOUND_IDS = new Set([
  'bulgarian-split-squat',
  'hack-squat',
]);

const CALF_CORE_IDS = new Set([
  'standing-calf-raise',
  'seated-calf-raise',
  'hanging-leg-raises',
  'cable-crunch',
  'weighted-plank',
]);

const TENSION_ISOLATION_IDS = new Set([
  'db-shrugs',
  'heavy-barbell-curls',
  'skullcrushers',
  'preacher-curl',
  'leg-extensions',
  'leg-curls',
]);

const CANONICAL_ID_INDEX = new Map<string, number>(
  EXERCISES.map((ex, idx) => [ex.id, idx])
);

export function getCanonicalCategoryRank(category: string): number {
  const idx = (CANONICAL_CATEGORY_ORDER as readonly string[]).indexOf(category);
  return idx >= 0 ? idx : CANONICAL_CATEGORY_ORDER.length;
}

function getExerciseDayOrderTier(ex: Exercise): number {
  if (ex.category === 'Warmup') return 0;
  if (HEAVY_COMPOUND_IDS.has(ex.id)) return 1;
  if (SECONDARY_COMPOUND_IDS.has(ex.id)) return 2;
  if (CALF_CORE_IDS.has(ex.id) || ex.category === 'Core') return 4;
  return 3;
}

/**
 * Sorts a workout day's default exercises per ACE/ExRx/NSCA order:
 * warm-ups first, heavy compounds, secondary/machine compounds, isolations, then calves/core.
 * Ties preserve canonical EXERCISES index order. Never use to override explicit user custom order.
 */
export function sortExercisesForDay(list: Exercise[]): Exercise[] {
  return [...list].sort((a, b) => {
    const tierDiff = getExerciseDayOrderTier(a) - getExerciseDayOrderTier(b);
    if (tierDiff !== 0) return tierDiff;
    const idxA = CANONICAL_ID_INDEX.get(a.id) ?? 999;
    const idxB = CANONICAL_ID_INDEX.get(b.id) ?? 999;
    return idxA - idxB;
  });
}

/**
 * Returns default rest period in seconds based on ACE/NSCA bands:
 * - Warm-ups: 30s
 * - Heavy compounds (squat, deadlift, bench, row, pull-up, OHP, RDL): 180s
 * - Other/machine compounds: 120-150s
 * - Isolation: 60-90s
 * - Calves/Core: 60s
 */
export function getDefaultRestSeconds(exercise: Exercise): number {
  if (exercise.category === 'Warmup') return 30;
  if (HEAVY_COMPOUND_IDS.has(exercise.id)) return 180;
  if (LOWER_SECONDARY_COMPOUND_IDS.has(exercise.id)) return 150;
  if (SECONDARY_COMPOUND_IDS.has(exercise.id)) return 120;
  if (CALF_CORE_IDS.has(exercise.id) || exercise.category === 'Core') return 60;
  if (TENSION_ISOLATION_IDS.has(exercise.id)) return 90;
  if (exercise.primaryMuscles?.some((m) => m.toLowerCase().includes('calv'))) return 60;
  if (exercise.type === 'Mechanical Tension') {
    return ['Legs', 'Back', 'Chest'].includes(exercise.category) ? 150 : 120;
  }
  return 60;
}
