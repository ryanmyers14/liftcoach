// Turns the setup-quiz answers into a weekly program and starting weights.
import { MAX_BODYWEIGHT, MIN_BODYWEIGHT } from "./bodyweight.js";
import { isAccessory, MUSCLES, musclesFor } from "./exercises.js";
import { MAX_WEIGHT } from "./numbers.js";

export const EXPERIENCE_LEVELS = [
  { key: "beginner", label: "Under 6 months", detail: "New, or getting back into it" },
  { key: "intermediate", label: "6 months to 2 years", detail: "You train fairly regularly" },
  { key: "advanced", label: "2+ years", detail: "Consistent, serious training" },
];

export const SESSION_LENGTHS = [
  { key: 30, label: "30 minutes", detail: "Up to 3 exercises a day" },
  { key: 45, label: "45 minutes", detail: "Up to 4 exercises a day" },
  { key: 60, label: "60 minutes or more", detail: "The full workout" },
];

export const GOALS = [
  { key: "strength", label: "Get stronger", detail: "4 sets on the main lifts, 3 on the rest" },
  { key: "muscle", label: "Build muscle", detail: "3 sets per exercise" },
  { key: "both", label: "A bit of both", detail: "Balanced, 3 sets per exercise" },
];

export const EQUIPMENT = [
  { key: "gym", label: "Full gym", detail: "Barbells, machines and dumbbells" },
  { key: "dumbbells", label: "Dumbbells and a bench", detail: "Home setup. Weights are per hand." },
];

export const INJURY_AREAS = [
  { key: "shoulders", label: "Shoulders" },
  { key: "knees", label: "Knees" },
  { key: "lowerBack", label: "Lower back" },
  { key: "wrists", label: "Wrists" },
  { key: "elbows", label: "Elbows" },
  { key: "hips", label: "Hips" },
  { key: "neck", label: "Neck" },
  { key: "ankles", label: "Ankles" },
];

export const MIN_DAYS = 2;
export const MAX_DAYS = 6;

// The lifts the quiz asks about, per equipment. Other exercises are estimated from these.
export const QUIZ_LIFTS = {
  gym: ["Bench press", "Back squat", "Deadlift", "Overhead press", "Barbell row", "Leg press", "Lat pulldown", "Dumbbell curl"],
  dumbbells: [
    "Dumbbell bench press",
    "Goblet squat",
    "Dumbbell Romanian deadlift",
    "Dumbbell shoulder press",
    "Dumbbell row",
    "Dumbbell lunge",
    "Dumbbell curl",
  ],
};

// Main lifts come first and accessories last, so a shorter session drops accessories first.
const FULL_BODY_DAYS = [
  { name: "Full body A", exercises: ["Back squat", "Bench press", "Barbell row", "Dumbbell curl", "Weighted crunch"] },
  { name: "Full body B", exercises: ["Deadlift", "Overhead press", "Lat pulldown", "Overhead triceps extension", "Calf raise"] },
  { name: "Full body C", exercises: ["Leg press", "Incline dumbbell press", "Barbell row", "Rear delt fly", "Dumbbell curl"] },
];

const UPPER_LOWER_DAYS = [
  { name: "Upper A", exercises: ["Bench press", "Barbell row", "Overhead press", "Dumbbell curl", "Overhead triceps extension", "Rear delt fly"] },
  { name: "Lower A", exercises: ["Back squat", "Romanian deadlift", "Leg press", "Calf raise", "Weighted crunch"] },
  { name: "Upper B", exercises: ["Overhead press", "Lat pulldown", "Incline dumbbell press", "Dumbbell curl", "Overhead triceps extension", "Lateral raise"] },
  { name: "Lower B", exercises: ["Deadlift", "Hip thrust", "Leg press", "Calf raise", "Weighted crunch"] },
];

// The B days use different lifts from the A days, so a 5 or 6 day week is not the same three workouts twice.
const PUSH_PULL_LEGS_DAYS = [
  { name: "Push A", exercises: ["Bench press", "Overhead press", "Incline dumbbell press", "Lateral raise", "Overhead triceps extension"] },
  { name: "Pull A", exercises: ["Barbell row", "Lat pulldown", "Rear delt fly", "Dumbbell curl", "Weighted crunch"] },
  { name: "Legs A", exercises: ["Back squat", "Deadlift", "Leg press", "Calf raise", "Weighted crunch"] },
  { name: "Push B", exercises: ["Incline barbell press", "Machine chest press", "Cable fly", "Triceps pushdown", "Seated calf raise"] },
  { name: "Pull B", exercises: ["Cable row", "Lat pulldown", "Face pull", "Hammer curl", "Cable crunch"] },
  { name: "Legs B", exercises: ["Romanian deadlift", "Bulgarian split squat", "Hip thrust", "Leg curl", "Leg extension", "Seated calf raise"] },
];

// The templates above use full-gym names. These swap in what a home setup has.
const EQUIPMENT_SWAPS = {
  gym: {},
  dumbbells: {
    "Bench press": "Dumbbell bench press",
    "Back squat": "Goblet squat",
    "Deadlift": "Dumbbell Romanian deadlift",
    "Romanian deadlift": "Dumbbell Romanian deadlift",
    "Overhead press": "Dumbbell shoulder press",
    "Barbell row": "Dumbbell row",
    "Lat pulldown": "Dumbbell pullover",
    "Leg press": "Dumbbell lunge",
    "Incline barbell press": "Incline dumbbell press",
    "Machine chest press": "Dumbbell bench press",
    "Cable fly": "Dumbbell bench press",
    "Leg extension": "Dumbbell lunge",
    "Triceps pushdown": "Overhead triceps extension",
    "Seated calf raise": "Calf raise",
    "Cable row": "Dumbbell row",
    "Face pull": "Dumbbell pullover",
    "Cable crunch": "Weighted crunch",
    "Bulgarian split squat": "Dumbbell lunge",
    "Leg curl": "Hip thrust",
  },
};

// Applied after the equipment swaps: replaces exercises that load a sore area, or drops them (null).
// Areas are applied in the order of INJURY_AREAS, not the order they were ticked, so a combination
// always gives the same program.
const INJURY_SWAPS = {
  shoulders: {
    "Overhead press": "Lateral raise",
    "Dumbbell shoulder press": "Lateral raise",
    "Incline dumbbell press": null,
    "Overhead triceps extension": null,
  },
  knees: {
    "Back squat": "Hip thrust",
    "Leg press": "Hip thrust",
    "Goblet squat": "Hip thrust",
    "Dumbbell lunge": "Hip thrust",
  },
  lowerBack: {
    "Deadlift": "Hip thrust",
    "Romanian deadlift": "Hip thrust",
    "Dumbbell Romanian deadlift": "Hip thrust",
    "Barbell row": "Lat pulldown",
    "Weighted crunch": null,
  },
  wrists: {
    "Bench press": "Machine chest press",
    "Incline barbell press": "Machine chest press",
    "Dumbbell bench press": null,
    "Incline dumbbell press": null,
    "Overhead press": "Lateral raise",
    "Dumbbell shoulder press": "Lateral raise",
    "Dumbbell curl": "Hammer curl",
  },
  elbows: {
    "Overhead triceps extension": null,
    "Triceps pushdown": null,
    "Dumbbell curl": null,
    "Hammer curl": null,
  },
  hips: {
    "Back squat": "Leg curl",
    "Goblet squat": null,
    "Leg press": null,
    "Dumbbell lunge": null,
    "Bulgarian split squat": null,
    "Hip thrust": null,
  },
  neck: {
    "Back squat": "Leg press",
    "Overhead press": "Lateral raise",
    "Dumbbell shoulder press": "Lateral raise",
  },
  ankles: {
    "Back squat": "Leg press",
    "Goblet squat": null,
    "Dumbbell lunge": null,
    "Bulgarian split squat": "Leg extension",
    "Calf raise": null,
    "Seated calf raise": null,
  },
};

// If injuries remove every exercise from a day, it gets these instead (the first ones no ticked area touches),
// so a training day is never empty. Each has a starting weight for its equipment.
const SAFE_FILLERS = {
  gym: ["Lat pulldown", "Cable row", "Rear delt fly", "Face pull", "Lateral raise", "Weighted crunch"],
  dumbbells: ["Dumbbell row", "Dumbbell pullover", "Rear delt fly", "Lateral raise", "Weighted crunch"],
};
const FILLER_COUNT = 2;

export const MAX_EXERCISES_BY_MINUTES = { 30: 3, 45: 4 };

// Starting weights for exercises the quiz does not ask about, as a fraction of a lift it does.
const ESTIMATES = {
  gym: [
    { exercise: "Romanian deadlift", basedOn: "Deadlift", ratio: 0.7 },
    { exercise: "Hip thrust", basedOn: "Back squat", ratio: 0.9 },
    { exercise: "Lateral raise", basedOn: "Overhead press", ratio: 0.15 },
    { exercise: "Incline dumbbell press", basedOn: "Bench press", ratio: 0.35 },
    { exercise: "Overhead triceps extension", basedOn: "Bench press", ratio: 0.3 },
    { exercise: "Rear delt fly", basedOn: "Bench press", ratio: 0.1 },
    { exercise: "Calf raise", basedOn: "Back squat", ratio: 0.25 },
    { exercise: "Weighted crunch", basedOn: "Bench press", ratio: 0.15 },
    { exercise: "Incline barbell press", basedOn: "Bench press", ratio: 0.8 },
    { exercise: "Machine chest press", basedOn: "Bench press", ratio: 0.8 },
    { exercise: "Cable fly", basedOn: "Bench press", ratio: 0.2 },
    { exercise: "Leg extension", basedOn: "Back squat", ratio: 0.3 },
    { exercise: "Triceps pushdown", basedOn: "Bench press", ratio: 0.35 },
    { exercise: "Seated calf raise", basedOn: "Back squat", ratio: 0.2 },
    { exercise: "Cable row", basedOn: "Barbell row", ratio: 0.8 },
    { exercise: "Face pull", basedOn: "Bench press", ratio: 0.15 },
    { exercise: "Hammer curl", basedOn: "Dumbbell curl", ratio: 1 },
    { exercise: "Cable crunch", basedOn: "Bench press", ratio: 0.25 },
    { exercise: "Bulgarian split squat", basedOn: "Back squat", ratio: 0.3 },
    { exercise: "Leg curl", basedOn: "Back squat", ratio: 0.3 },
  ],
  dumbbells: [
    { exercise: "Dumbbell pullover", basedOn: "Dumbbell row", ratio: 0.7 },
    { exercise: "Hip thrust", basedOn: "Goblet squat", ratio: 1 },
    { exercise: "Lateral raise", basedOn: "Dumbbell shoulder press", ratio: 0.15 },
    { exercise: "Incline dumbbell press", basedOn: "Dumbbell bench press", ratio: 0.9 },
    { exercise: "Overhead triceps extension", basedOn: "Dumbbell bench press", ratio: 0.8 },
    { exercise: "Rear delt fly", basedOn: "Dumbbell bench press", ratio: 0.3 },
    { exercise: "Calf raise", basedOn: "Goblet squat", ratio: 1 },
    { exercise: "Weighted crunch", basedOn: "Dumbbell bench press", ratio: 0.4 },
    { exercise: "Hammer curl", basedOn: "Dumbbell curl", ratio: 1 },
  ],
};

// A rough 8-rep weight as a fraction of bodyweight for a beginner, used for lifts left blank.
const BODYWEIGHT_RATIOS = {
  "Bench press": 0.5,
  "Back squat": 0.6,
  "Deadlift": 0.8,
  "Overhead press": 0.35,
  "Barbell row": 0.45,
  "Leg press": 1.2,
  "Lat pulldown": 0.5,
  "Dumbbell curl": 0.1,
  "Dumbbell bench press": 0.2,
  "Goblet squat": 0.3,
  "Dumbbell Romanian deadlift": 0.25,
  "Dumbbell shoulder press": 0.13,
  "Dumbbell row": 0.2,
  "Dumbbell lunge": 0.15,
};

const EXPERIENCE_MULTIPLIERS = { beginner: 1, intermediate: 1.3, advanced: 1.6 };

const DEFAULT_PROFILE = {
  experience: "beginner",
  daysPerWeek: 3,
  sessionMinutes: 60,
  goal: "both",
  equipment: "gym",
  injuries: [],
  bodyweight: null,
  weights: {},
};

// Keeps only known injury areas, once each. A damaged value (null, text, an unknown name) becomes an empty list
// instead of crashing the app on load.
function cleanInjuries(injuries) {
  return Array.isArray(injuries) ? INJURY_AREAS.filter((area) => injuries.includes(area.key)).map((area) => area.key) : [];
}

const isPositiveNumber = (value) => typeof value === "number" && Number.isFinite(value) && value > 0;

// The most reps the quiz accepts for a recent hard set.
export const MAX_QUIZ_REPS = 30;

// A weight the quiz could have saved: up to the heaviest lift the app accepts, with reps as a whole number from 1 to 30.
const isQuizSet = (entry) =>
  isPositiveNumber(entry.weight) && entry.weight <= MAX_WEIGHT && Number.isInteger(entry.reps) && entry.reps >= 1 && entry.reps <= MAX_QUIZ_REPS;

// Keeps only the lifts saved as a positive weight, or as { weight, reps } with both positive. A damaged entry is
// dropped instead of putting "NaN" on screen.
function cleanWeights(weights) {
  const clean = {};
  for (const [lift, entry] of Object.entries(typeof weights === "object" && weights !== null ? weights : {})) {
    const normalized = typeof entry === "number" ? { weight: entry, reps: 8 } : entry;
    if (typeof normalized === "object" && normalized !== null && isQuizSet(normalized)) {
      clean[lift] = normalized;
    }
  }
  return clean;
}

// Fills in anything an older saved profile (or a partial one) is missing, and replaces any value that is not one
// the quiz could have saved (an unknown experience, equipment, or session length, a day count outside 2 to 6, a bodyweight outside 50 to 700 lb) with the default, so a damaged setup still opens.
export function withDefaults(profile) {
  const merged = { ...DEFAULT_PROFILE, ...profile };
  const validDays = Number.isInteger(merged.daysPerWeek) && merged.daysPerWeek >= MIN_DAYS && merged.daysPerWeek <= MAX_DAYS;
  return {
    ...merged,
    experience: Object.hasOwn(EXPERIENCE_MULTIPLIERS, merged.experience) ? merged.experience : DEFAULT_PROFILE.experience,
    equipment: Object.hasOwn(QUIZ_LIFTS, merged.equipment) ? merged.equipment : DEFAULT_PROFILE.equipment,
    daysPerWeek: validDays ? merged.daysPerWeek : DEFAULT_PROFILE.daysPerWeek,
    sessionMinutes: SESSION_LENGTHS.some((length) => length.key === merged.sessionMinutes) ? merged.sessionMinutes : DEFAULT_PROFILE.sessionMinutes,
    bodyweight: isPositiveNumber(merged.bodyweight) && merged.bodyweight >= MIN_BODYWEIGHT && merged.bodyweight <= MAX_BODYWEIGHT ? merged.bodyweight : null,
    weights: cleanWeights(profile.weights),
    injuries: cleanInjuries(profile.injuries),
  };
}

function roundToFive(weight) {
  return Math.max(5, Math.round(weight / 5) * 5);
}

// Epley estimate: the weight you could lift for 8 reps, given a weight and the reps you got with it.
export function eightRepWeight(weight, reps) {
  return roundToFive((weight * (1 + reps / 30)) / (1 + 8 / 30));
}

function daysForSplit(daysPerWeek) {
  if (daysPerWeek <= 3) {
    return FULL_BODY_DAYS.slice(0, daysPerWeek);
  }
  if (daysPerWeek === 4) {
    return UPPER_LOWER_DAYS;
  }
  if (daysPerWeek === 5) {
    // Skips Pull B so the week still has two leg days.
    return PUSH_PULL_LEGS_DAYS.filter((day) => day.name !== "Pull B");
  }
  return PUSH_PULL_LEGS_DAYS;
}

function exercisesForDay(templateNames, { equipment, injuries, sessionMinutes }) {
  const swapped = templateNames.map((name) => {
    let result = EQUIPMENT_SWAPS[equipment][name] ?? name;
    for (const { key } of INJURY_AREAS) {
      if (injuries.includes(key) && result !== null && INJURY_SWAPS[key][result] !== undefined) {
        result = INJURY_SWAPS[key][result];
      }
    }
    return result;
  });
  const unique = [...new Set(swapped.filter((name) => name !== null))];
  if (unique.length === 0) {
    const touched = (name) => INJURY_AREAS.some(({ key }) => injuries.includes(key) && INJURY_SWAPS[key][name] !== undefined);
    return SAFE_FILLERS[equipment].filter((name) => !touched(name)).slice(0, FILLER_COUNT);
  }
  return unique.slice(0, MAX_EXERCISES_BY_MINUTES[sessionMinutes] ?? unique.length);
}

// Returns [{ name, exercises: [{ name, sets }] }], one entry per training day in the week.
export function buildProgram(answers) {
  const profile = withDefaults(answers);
  const mainLiftSets = profile.goal === "strength" ? 4 : 3;
  return daysForSplit(profile.daysPerWeek).map((day) => ({
    name: day.name,
    exercises: exercisesForDay(day.exercises, profile).map((name) => ({ name, sets: isAccessory(name) ? 3 : mainLiftSets })),
  }));
}

// Returns { "Bench press": { weight: 135, basedOn: null }, "Hip thrust": { weight: 155, basedOn: "Back squat" } }.
// basedOn says where an estimate came from: a lift, or "bodyweight".
export function startingWeights(answers) {
  const profile = withDefaults(answers);
  const result = {};
  for (const [lift, { weight, reps }] of Object.entries(profile.weights)) {
    result[lift] = { weight: eightRepWeight(weight, reps), basedOn: null };
  }
  if (profile.bodyweight !== null) {
    const multiplier = EXPERIENCE_MULTIPLIERS[profile.experience];
    for (const lift of QUIZ_LIFTS[profile.equipment]) {
      if (result[lift] === undefined) {
        result[lift] = { weight: roundToFive(profile.bodyweight * BODYWEIGHT_RATIOS[lift] * multiplier), basedOn: "bodyweight" };
      }
    }
  }
  for (const { exercise, basedOn, ratio } of ESTIMATES[profile.equipment]) {
    if (result[exercise] === undefined && result[basedOn] !== undefined) {
      result[exercise] = { weight: roundToFive(result[basedOn].weight * ratio), basedOn };
    }
  }
  return result;
}

// The day to show first today. A skip made today names the day it moved to ({ date, from, next }),
// so skipping always lands on the day after the one you skipped; otherwise it is the rotation's day.
// With dayCount (the number of days in the program), a saved skip that names a day outside the program is ignored.
export function startDayIndex(skips, today, rotationIndex, dayCount = Infinity) {
  const skipsToday = skips.filter((skip) => skip.date === today && Number.isInteger(skip.next) && skip.next >= 0 && skip.next < dayCount);
  return skipsToday.length === 0 ? rotationIndex : skipsToday[skipsToday.length - 1].next;
}

// Counts weekly sets for each muscle an exercise mainly trains. Returns { Chest: 10, ... } for muscles with sets.
export function weeklyMuscleSets(program) {
  const totals = {};
  for (const day of program) {
    for (const { name, sets } of day.exercises) {
      for (const muscle of musclesFor(name)) {
        totals[muscle] = (totals[muscle] ?? 0) + sets;
      }
    }
  }
  return Object.fromEntries(MUSCLES.filter((muscle) => totals[muscle] !== undefined).map((muscle) => [muscle, totals[muscle]]));
}
