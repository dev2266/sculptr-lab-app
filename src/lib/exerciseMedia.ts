export interface ExerciseMediaEntry {
  movementVideo?: string;
  muscleImage?: string;
  primaryLabel: string;
  secondaryLabels: string[];
}

export type ExerciseMediaBadge = 'Video' | 'Guide';

export const EXERCISE_MEDIA: Record<string, ExerciseMediaEntry> = {
  'bench-press': {
    movementVideo: '/media/bench-press-movement.mp4',
    muscleImage: '/media/bench-press-muscles.jpg',
    primaryLabel: 'Mid Chest',
    secondaryLabels: ['Front Delts', 'Triceps'],
  },
  'incline-db-press': {
    movementVideo: '/media/incline-db-press-movement.mp4',
    muscleImage: '/media/incline-db-press-muscles.jpg',
    primaryLabel: 'Upper Chest',
    secondaryLabels: ['Front Delts', 'Triceps'],
  },
  'weighted-pullups': {
    movementVideo: '/media/weighted-pullups-movement.mp4',
    muscleImage: '/media/weighted-pullups-muscles.jpg',
    primaryLabel: 'Lats',
    secondaryLabels: ['Rear Delts', 'Biceps'],
  },
  'rdl': {
    movementVideo: '/media/rdl-movement.mp4',
    muscleImage: '/media/romanian-deadlift-muscles.jpg',
    primaryLabel: 'Hamstrings, Glutes',
    secondaryLabels: ['Erectors'],
  },
  'leg-extensions': {
    movementVideo: '/media/leg-extensions-movement.mp4',
    muscleImage: '/media/leg-extensions-muscles.jpg',
    primaryLabel: 'Quadriceps',
    secondaryLabels: [],
  },
  'overhead-press': {
    movementVideo: '/media/overhead-press-movement.mp4',
    muscleImage: '/media/overhead-press-muscles.jpg',
    primaryLabel: 'Front+Side Delts',
    secondaryLabels: ['Triceps', 'Upper Chest'],
  },
  'barbell-rows': {
    movementVideo: '/media/barbell-rows-movement.mp4',
    muscleImage: '/media/barbell-rows-muscles.jpg',
    primaryLabel: 'Mid Back+Lats',
    secondaryLabels: ['Rear Delts', 'Biceps'],
  },
  'heavy-barbell-curls': {
    movementVideo: '/media/heavy-barbell-curls-movement.mp4',
    muscleImage: '/media/heavy-barbell-curls-muscles.jpg',
    primaryLabel: 'Biceps',
    secondaryLabels: ['Forearms'],
  },
  'skullcrushers': {
    movementVideo: '/media/skullcrushers-movement.mp4',
    muscleImage: '/media/skullcrushers-muscles.jpg',
    primaryLabel: 'Triceps Long Head',
    secondaryLabels: ['Triceps Lateral Head'],
  },
  'squat': {
    movementVideo: '/media/squat-movement.mp4',
    muscleImage: '/media/squat-muscles.jpg',
    primaryLabel: 'Quadriceps',
    secondaryLabels: ['Glutes', 'Hamstrings'],
  },
  'standing-calf-raise': {
    movementVideo: undefined,
    muscleImage: '/media/standing-calf-raise-muscles.jpg',
    primaryLabel: 'Gastrocnemius',
    secondaryLabels: ['Soleus'],
  },
  'weighted-plank': {
    movementVideo: undefined,
    muscleImage: '/media/weighted-plank-muscles.jpg',
    primaryLabel: 'Abs, Obliques',
    secondaryLabels: ['Glutes', 'Quads'],
  },
  'lateral-raise': {
    movementVideo: '/media/lateral-raise-movement.mp4',
    muscleImage: '/media/lateral-raise-muscles.jpg',
    primaryLabel: 'Side Delts',
    secondaryLabels: ['Front Delts', 'Rear Delts', 'Traps'],
  },
  'cable-rows': {
    movementVideo: '/media/cable-rows-movement.mp4',
    muscleImage: '/media/seated-cable-rows-muscles.jpg',
    primaryLabel: 'Lats, Upper Back',
    secondaryLabels: ['Biceps', 'Rear Delts'],
  },
  'leg-curls': {
    movementVideo: undefined,
    muscleImage: '/media/seated-leg-curls-muscles.jpg',
    primaryLabel: 'Hamstrings',
    secondaryLabels: ['Calves'],
  },
  'seated-calf-raise': {
    movementVideo: undefined,
    muscleImage: '/media/seated-calf-raise-muscles.jpg',
    primaryLabel: 'Soleus',
    secondaryLabels: ['Gastrocnemius'],
  },
  'hanging-leg-raises': {
    movementVideo: '/media/hanging-leg-raises-movement.mp4',
    muscleImage: '/media/hanging-leg-raises-muscles.jpg',
    primaryLabel: 'Abs, Hip Flexors',
    secondaryLabels: ['Obliques'],
  },
  'deadlift': {
    movementVideo: '/media/deadlift-movement.mp4',
    muscleImage: '/media/conventional-deadlift-muscles.jpg',
    primaryLabel: 'Glutes, Hamstrings, Erectors',
    secondaryLabels: ['Quads', 'Traps'],
  },
  'dips': {
    movementVideo: '/media/dips-movement.mp4',
    muscleImage: '/media/weighted-dips-muscles.jpg',
    primaryLabel: 'Lower Chest, Triceps',
    secondaryLabels: ['Front Delts'],
  },
  'lat-pulldown': {
    movementVideo: '/media/lat-pulldown-movement.mp4',
    muscleImage: '/media/lat-pulldown-muscles.jpg',
    primaryLabel: 'Lats',
    secondaryLabels: ['Biceps', 'Upper Back'],
  },
  'face-pulls': {
    movementVideo: '/media/face-pulls-movement.mp4',
    muscleImage: '/media/face-pulls-muscles.jpg',
    primaryLabel: 'Rear Delts, Upper Back',
    secondaryLabels: ['Upper Traps'],
  },
  'hack-squat': {
    movementVideo: '/media/hack-squat-movement.mp4',
    muscleImage: '/media/hack-squat-muscles.jpg',
    primaryLabel: 'Quadriceps',
    secondaryLabels: ['Glutes'],
  },
  'cable-flyes-low-to-high': {
    movementVideo: '/media/cable-flyes-low-to-high-movement.mp4',
    muscleImage: '/media/cable-flyes-muscles.jpg',
    primaryLabel: 'Upper Chest',
    secondaryLabels: ['Front Delts'],
  },
  'db-shrugs': {
    movementVideo: '/media/db-shrugs-movement.mp4',
    muscleImage: '/media/dumbbell-shrugs-muscles.jpg',
    primaryLabel: 'Upper Traps',
    secondaryLabels: ['Forearms'],
  },
  'preacher-curl': {
    movementVideo: '/media/preacher-curl-movement.mp4',
    muscleImage: '/media/preacher-curls-muscles.jpg',
    primaryLabel: 'Biceps',
    secondaryLabels: ['Forearms'],
  },
  'rope-pushdowns': {
    movementVideo: undefined,
    muscleImage: '/media/rope-pushdowns-muscles.jpg',
    primaryLabel: 'Triceps Lateral Head',
    secondaryLabels: ['Triceps Long Head'],
  },
  'hammer-curl': {
    movementVideo: '/media/hammer-curl-movement.mp4',
    muscleImage: '/media/hammer-curls-muscles.jpg',
    primaryLabel: 'Brachialis, Forearm',
    secondaryLabels: ['Biceps'],
  },
  'close-grip-bench': {
    movementVideo: '/media/close-grip-bench-movement.mp4',
    muscleImage: '/media/close-grip-bench-muscles.jpg',
    primaryLabel: 'Triceps',
    secondaryLabels: ['Mid Chest', 'Front Delts'],
  },
  'overhead-cable-extension': {
    movementVideo: undefined,
    muscleImage: '/media/overhead-cable-extension-muscles.jpg',
    primaryLabel: 'Triceps Long Head',
    secondaryLabels: ['Triceps Lateral Head'],
  },
  'bulgarian-split-squat': {
    movementVideo: '/media/bulgarian-split-squat-movement.mp4',
    muscleImage: '/media/bulgarian-split-squat-muscles.jpg',
    primaryLabel: 'Quads, Glutes',
    secondaryLabels: ['Hamstrings'],
  },
  'cable-crunch': {
    movementVideo: undefined,
    muscleImage: '/media/cable-crunches-muscles.jpg',
    primaryLabel: 'Abs',
    secondaryLabels: ['Obliques'],
  },
  'single-arm-db-row': {
    movementVideo: '/media/single-arm-db-row-movement.mp4',
    muscleImage: '/media/single-arm-db-row-muscles.jpg',
    primaryLabel: 'Lats, Upper Back',
    secondaryLabels: ['Biceps', 'Rear Delts'],
  },
  'arm-circles': {
    movementVideo: undefined,
    muscleImage: '/media/arm-circles-muscles.jpg',
    primaryLabel: 'Front, Side Delts',
    secondaryLabels: ['Rear Delts'],
  },
  'leg-swings': {
    movementVideo: undefined,
    muscleImage: '/media/leg-swings-muscles.jpg',
    primaryLabel: 'Hip Flexors, Glutes',
    secondaryLabels: ['Hamstrings', 'Adductors'],
  },
  'cat-cow': {
    movementVideo: undefined,
    muscleImage: '/media/cat-cow-muscles.jpg',
    primaryLabel: 'Erectors',
    secondaryLabels: ['Abs'],
  },
  'bird-dog': {
    movementVideo: undefined,
    muscleImage: '/media/bird-dog-muscles.jpg',
    primaryLabel: 'Glutes, Erectors',
    secondaryLabels: ['Abs', 'Delts'],
  },
  'worlds-greatest-stretch': {
    movementVideo: undefined,
    muscleImage: '/media/worlds-greatest-stretch-muscles.jpg',
    primaryLabel: 'Hip Flexors, Hamstrings',
    secondaryLabels: ['Glutes', 'Upper Back'],
  },
  'band-pull-aparts': {
    movementVideo: undefined,
    muscleImage: '/media/band-pull-aparts-muscles.jpg',
    primaryLabel: 'Rear Delts, Upper Back',
    secondaryLabels: ['Upper Traps'],
  },
  'scapular-pushups': {
    movementVideo: undefined,
    muscleImage: '/media/scapular-pushups-muscles.jpg',
    primaryLabel: 'Serratus Anterior',
    secondaryLabels: ['Chest'],
  },
  'glute-bridges': {
    movementVideo: undefined,
    muscleImage: '/media/glute-bridges-muscles.jpg',
    primaryLabel: 'Glutes',
    secondaryLabels: ['Hamstrings'],
  },
  'bodyweight-squats': {
    movementVideo: undefined,
    muscleImage: '/media/bodyweight-squats-muscles.jpg',
    primaryLabel: 'Quads, Glutes',
    secondaryLabels: ['Hamstrings'],
  },
  'inchworms': {
    movementVideo: undefined,
    muscleImage: '/media/inchworms-muscles.jpg',
    primaryLabel: 'Hamstrings, Calves',
    secondaryLabels: ['Front Delts', 'Abs'],
  },
  'shoulder-dislocates': {
    movementVideo: undefined,
    muscleImage: '/media/shoulder-dislocates-muscles.jpg',
    primaryLabel: 'Delts',
    secondaryLabels: ['Chest', 'Lats'],
  },
  'hip-circles': {
    movementVideo: undefined,
    muscleImage: '/media/hip-circles-muscles.jpg',
    primaryLabel: 'Glutes, Hip Flexors',
    secondaryLabels: ['Adductors'],
  },
  'wrist-circles': {
    movementVideo: undefined,
    muscleImage: '/media/wrist-circles-muscles.jpg',
    primaryLabel: 'Forearms',
    secondaryLabels: [],
  },
  'ankle-circles': {
    movementVideo: undefined,
    muscleImage: '/media/ankle-circles-muscles.jpg',
    primaryLabel: 'Calves, Soleus',
    secondaryLabels: ['Tibialis'],
  },
  'dynamic-chest-stretch': {
    movementVideo: undefined,
    muscleImage: '/media/dynamic-chest-stretch-muscles.jpg',
    primaryLabel: 'Chest',
    secondaryLabels: ['Front Delts'],
  },
};

export function hasExerciseVideo(exerciseId: string): boolean {
  return Boolean(EXERCISE_MEDIA[exerciseId]?.movementVideo);
}

export function getExerciseMediaBadge(exerciseId: string): ExerciseMediaBadge {
  return hasExerciseVideo(exerciseId) ? 'Video' : 'Guide';
}

export const BUILT_IN_VIDEO_COUNT = Object.values(EXERCISE_MEDIA).filter((entry) =>
  Boolean(entry.movementVideo)
).length;

