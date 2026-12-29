// Everything you might want to tune lives here: season, quests, XP and exercises.
// Weights are in lb. `reps: [low, high]` is the range the app moves you through:
// "too easy" adds repStep reps until the top, then adds weightStep and restarts at the bottom.
// "Too hard" does the reverse. `fixed: true` means the target never changes by itself.
// kettlebell: true / false shows an exercise only with / without a kettlebell at home.
// Once B moves to the gym (kettlebellAtGymFrom) the kettlebell version is always used.
export const CONFIG = {
  season: {
    start: '2027-01-04', // must be a Monday
    weeks: 12,
    acts: [
      { name: 'Rebuild', from: 1 },
      { name: 'Level up', from: 5 },
      { name: 'Unleash', from: 9 },
    ],
    lighterWeeks: [8],
  },

  sideXpPerWeek: 3, // only the first 3 side quests each week earn XP
  shortShare: 0.5, // the 10-minute version earns half
  shortSets: 2,
  backupEveryDays: 7,
  kettlebellAtGymFrom: 4,

  // Monday to Sunday. The last entry whose fromWeek has arrived is used.
  schedule: [
    { fromWeek: 1, days: ['A', 'walk', 'B', 'walk', 'C', null, null] },
    { fromWeek: 4, days: ['topgolf', 'A', 'B', 'walk', 'C', null, null] },
  ],

  quests: {
    A: { name: 'Strength', kind: 'main', xp: 10, stat: 'Strength', icon: 'sword', about: 'Full-body lifting at the gym. Rest about 90 seconds between sets.' },
    B: { name: 'Power', kind: 'main', xp: 10, stat: 'Power', icon: 'bolt', about: 'Move fast, rest fully. Stop a set when you slow down.' },
    C: { name: 'Climb', kind: 'main', xp: 10, stat: 'Grip', icon: 'peak', about: 'Easy climbing, then grip work. Rest as long as you like.' },
    walk: { name: 'Treadmill walk', kind: 'side', xp: 3, stat: 'Stamina', icon: 'boot', about: '20 minutes at a pace where you can still talk.' },
    meditation: { name: 'Meditation', kind: 'side', xp: 3, stat: 'Focus', icon: 'candle', about: '5 quiet minutes. Any day, once a day.' },
    topgolf: { name: 'TopGolf league', kind: 'side', xp: 3, stat: 'Focus', icon: 'flag', about: 'Monday league night.', fromWeek: 4, oncePerWeek: true },
  },

  // short: true means it is part of the 10-minute version.
  exercises: {
    A: [
      { id: 'goblet-squat', name: 'Goblet squat', sets: 3, reps: [8, 12], weight: 25, weightStep: 5, short: true, how: 'Hold one dumbbell at your chest and sit down between your knees.' },
      { id: 'db-bench', name: 'Dumbbell bench press', sets: 3, reps: [8, 12], weight: 20, weightStep: 5, each: 'each hand', short: true, how: 'Lower to chest level, then press up.' },
      { id: 'cable-row', name: 'Seated cable row', sets: 3, reps: [8, 12], weight: 50, weightStep: 10, short: true, how: 'Sit tall and pull the handle to your ribs.' },
      { id: 'db-rdl', name: 'Dumbbell Romanian deadlift', sets: 3, reps: [8, 12], weight: 20, weightStep: 5, each: 'each hand', how: 'Soft knees, push your hips back, keep your back flat.' },
      { id: 'lat-pulldown', name: 'Lat pulldown', sets: 3, reps: [8, 12], weight: 60, weightStep: 10, how: 'Pull the bar to your upper chest without leaning far back.' },
      { id: 'plank', name: 'Plank', sets: 3, reps: [20, 60], repStep: 5, unit: 'sec', top: 'At the top of the range. Hold here.', how: 'Elbows under shoulders, body in one line.' },
    ],
    B: [
      { id: 'fast-squat', kettlebell: false, name: 'Fast bodyweight squat', sets: 4, reps: [6, 12], short: true, top: 'At the top of the range. Hold here.', how: 'Lower slowly, stand up fast. Keep your feet on the floor.' },
      { id: 'fast-pushup', kettlebell: false, name: 'Fast incline push-up', sets: 3, reps: [6, 12], short: true, top: 'Top of the range. Try a lower surface.', how: 'Hands on a sturdy bench or counter. Lower slowly, push fast.' },
      { id: 'bridge', kettlebell: false, name: 'Single-leg glute bridge', sets: 3, reps: [6, 12], each: 'per side', top: 'At the top of the range. Hold here.', how: 'On your back, one foot down. Drive your hips up fast, lower slowly.' },
      { id: 'kb-swing', kettlebell: true, name: 'Kettlebell swing', sets: 4, reps: [8, 14], weight: 25, weightStep: 5, short: true, how: 'Snap your hips. Your arms only guide the bell. A dumbbell held by one end works too.' },
      { id: 'kb-press', kettlebell: true, name: 'Half-kneeling kettlebell press', sets: 3, reps: [6, 10], weight: 15, weightStep: 5, each: 'per side', short: true, how: 'One knee down, ribs tucked, press straight up. A dumbbell works too.' },
      { id: 'kb-carry', kettlebell: true, name: 'Kettlebell suitcase carry', sets: 3, reps: [20, 40], repStep: 5, unit: 'sec', weight: 25, weightStep: 5, each: 'per side', how: 'Bell in one hand. Walk tall and do not lean.' },
      { id: 'speed-swings', name: 'Golf sim speed swings', sets: 4, reps: [5, 5], fixed: true, toWeek: 3, how: 'Warm up with easy swings first. Then swing fast, with a minute between sets.' },
      { id: 'cable-chop', name: 'Fast cable rotation', sets: 3, reps: [6, 10], weight: 20, weightStep: 5, each: 'per side', fromWeek: 4, how: 'Turn hips first, like a golf swing. Return slowly.' },
    ],
    C: [
      { id: 'climb-warmup', name: 'Warm-up climbing', sets: 1, reps: [10, 10], unit: 'min', fixed: true, how: 'The easiest routes on the wall.' },
      { id: 'climbs', name: 'Comfortable climbs', sets: 1, reps: [4, 8], repStep: 1, unit: 'climbs', top: 'Top of the range. Try slightly harder routes.', how: 'Pick routes you expect to finish. Rest 2 to 3 minutes between them.' },
      { id: 'dead-hang', name: 'Dead hang', sets: 3, reps: [10, 40], repStep: 5, unit: 'sec', short: true, top: 'At the top of the range. Hold here.', how: 'Hang from a bar or a big hold, shoulders gently engaged.' },
      { id: 'scap-pull', name: 'Scapular pull-up', sets: 3, reps: [5, 12], repStep: 1, short: true, top: 'At the top of the range. Hold here.', how: 'Hang with straight arms and pull your shoulder blades down.' },
    ],
  },

  measures: [
    { id: 'clubhead', name: 'Clubhead speed', unit: 'mph' },
    { id: 'carry', name: 'Carry distance', unit: 'yd' },
    { id: 'waist', name: 'Waist', unit: 'in' },
    { id: 'pushups', name: 'Push-ups', unit: 'reps' },
    { id: 'walk20', name: '20-minute walk distance', unit: 'mi' },
  ],
};
