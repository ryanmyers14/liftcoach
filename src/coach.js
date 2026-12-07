// Progressive overload coach: double progression.
// Each exercise has a rep range (heavy lifts 6-10, most lifts 8-12, accessories 10-15).
// Once every set at your top weight reaches the top of the range, add weight and start
// again at the bottom. Until then, keep the weight and chase one more rep.
import { repRangeFor } from "./exercises.js";
import { UNITS, stepUp, unitOf } from "./units.js";

const round2 = (number) => Math.round(number * 100) / 100;

const LOWER_BODY_LIFT = /squat|deadlift|leg|lunge|rdl|hip thrust|calf/i;

export function isLowerBodyLift(exercise) {
  return LOWER_BODY_LIFT.test(exercise);
}

// How much the coach adds after a lift tops its rep range: 5 lb (2.5 kg) for upper-body lifts, 10 lb (5 kg) for lower-body
// lifts. Experienced lifters progress more slowly, so they add half as much. unit is "lb" or "kg"; weights are in that unit.
export function incrementFor(exercise, experience, unit = "lb") {
  const steps = UNITS[unitOf(unit)];
  const increment = isLowerBodyLift(exercise) ? steps.lowerStep : steps.upperStep;
  return experience === "advanced" ? increment / 2 : increment;
}

// sets: the sets from one session of one exercise, as { weight, reps }.
// Returns { weight, reps, reason } or null when there are no sets to learn from.
export function suggestNext(exercise, sets, experience, unit = "lb") {
  const label = unitOf(unit);
  if (sets.length === 0) {
    return null;
  }

  const [minReps, maxReps] = repRangeFor(exercise);
  const topWeight = Math.max(...sets.map((set) => set.weight));
  const topSets = sets.filter((set) => set.weight === topWeight);
  const fewestReps = Math.min(...topSets.map((set) => set.reps));

  if (fewestReps >= maxReps) {
    const increment = incrementFor(exercise, experience, label);
    return {
      weight: stepUp(topWeight, increment, label),
      reps: minReps,
      reason: `Every set at ${topWeight} ${label} hit ${maxReps} reps, so add ${increment} ${label} and aim for ${minReps}.`,
    };
  }

  return {
    weight: topWeight,
    reps: Math.max(fewestReps + 1, minReps),
    reason: `Your weakest set at ${topWeight} ${label} was ${fewestReps} reps. Keep the weight and aim for one more rep on every set until you reach ${maxReps}.`,
  };
}

// A plateau: this many sessions in a row at the same top weight, with the weakest top-weight set never gaining a rep.
const PLATEAU_SESSIONS = 3;
// A deload drops the top weight by this fraction.
const DELOAD_FRACTION = 0.9;
// Time away from a lift eases back in with lighter weight: 5% less from 14 days, 10% less from 21 days, and 20% less
// from 42 days.
const SHORT_AWAY_DAYS = 14;
const SHORT_AWAY_FRACTION = 0.95;
const AWAY_DAYS = 21;
const LONG_AWAY_DAYS = 42;
const LONG_AWAY_FRACTION = 0.8;

// The top weight of one session and the fewest reps on any set at that weight.
function topWeightResult(sets) {
  const weight = Math.max(...sets.map((set) => set.weight));
  return { weight, reps: Math.min(...sets.filter((set) => set.weight === weight).map((set) => set.reps)) };
}

// The weight for a lighter session: 10% less, rounded to a plate step (5 lb from 100 lb up and 2.5 lb below that; in kg
// 2.5 from 45 kg up and 1.25 below that) and always at least one step lighter, so a light lift does not round back to the
// same weight. Null when that would be zero.
function deloadWeight(weight, fraction = DELOAD_FRACTION, unit = "lb") {
  const steps = UNITS[unitOf(unit)];
  const step = weight >= steps.fineBelow ? steps.plate : steps.fineStep;
  const rounded = round2(Math.round((weight * fraction) / step) * step);
  // Always lighter: in pounds one step off; in kilograms the plate step just below (a weight converted from pounds, like
  // 2.27 kg, drops to 1.25 kg, not to 1.02 kg).
  const below = unitOf(unit) === "kg" ? round2((Math.ceil(weight / step - 1e-9) - 1) * step) : round2(weight - step);
  const lighter = rounded < weight ? rounded : below;
  return lighter > 0 ? lighter : null;
}

// What to lift next, from sessions of one exercise (each a list of { weight, reps }, oldest first). Normally this is
// suggestNext for the latest session. After a plateau it suggests a lighter session instead, with deload: true.
// daysAway (see daysSinceLastSession) is how long you have been away from this lift; at 14 days or more it suggests
// easing back in with lighter weight, with easeBack: true, and that wins over a plateau. Returns null when there are
// no sessions.
export function suggestForExercise(exercise, sessions, experience, daysAway = null, unit = "lb") {
  if (sessions.length === 0) {
    return null;
  }
  const label = unitOf(unit);
  const normal = suggestNext(exercise, sessions[sessions.length - 1], experience, label);
  if (Number.isFinite(daysAway) && daysAway >= SHORT_AWAY_DAYS) {
    const lastTop = topWeightResult(sessions[sessions.length - 1]).weight;
    const fraction = daysAway >= LONG_AWAY_DAYS ? LONG_AWAY_FRACTION : daysAway >= AWAY_DAYS ? DELOAD_FRACTION : SHORT_AWAY_FRACTION;
    const easedWeight = deloadWeight(lastTop, fraction, label);
    if (easedWeight !== null) {
      const minReps = repRangeFor(exercise)[0];
      return {
        weight: easedWeight,
        reps: minReps,
        easeBack: true,
        reason: `It's been ${daysAway} days since your last ${exercise} session. Ease back in at ${easedWeight} ${label} and aim for ${minReps} reps.`,
      };
    }
  }
  if (sessions.length < PLATEAU_SESSIONS) {
    return normal;
  }
  const results = sessions.slice(-PLATEAU_SESSIONS).map(topWeightResult);
  const [minReps, maxReps] = repRangeFor(exercise);
  const sameWeight = results.every((result) => result.weight === results[0].weight);
  const noProgress = results.every((result, index) => index === 0 || result.reps <= results[index - 1].reps);
  const lighter = deloadWeight(results[0].weight, DELOAD_FRACTION, label);
  if (!sameWeight || !noProgress || results[PLATEAU_SESSIONS - 1].reps >= maxReps || lighter === null) {
    return normal;
  }
  return {
    weight: lighter,
    reps: minReps,
    deload: true,
    reason: `You've been stuck at ${results[0].weight} ${label} for ${PLATEAU_SESSIONS} sessions (${results.map((result) => result.reps).join(", ")} reps). Take a lighter session at ${lighter} ${label} and aim for ${minReps} reps, then build back up.`,
  };
}

// How many calendar days ago the latest of these sessions was (each a list of sets with a "YYYY-MM-DD" date, oldest
// first), or null when there is nothing to say: no sessions, a session today or later, or a date that cannot be read.
export function daysSinceLastSession(sessions, today) {
  if (sessions.length === 0) {
    return null;
  }
  const toDay = (date) => {
    const [year, month, day] = String(date).split("-").map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  const days = toDay(today) - toDay(sessions[sessions.length - 1][0].date);
  return Number.isInteger(days) && days > 0 ? days : null;
}

// The sessions for one exercise, oldest first, each a list of its sets. With before ("YYYY-MM-DD"), only days
// earlier than that day. sets: every saved set as { exercise, weight, reps, date }.
export function recentSessions(sets, exercise, before) {
  const wanted = exercise.trim().toLowerCase();
  const days = new Map();
  for (const set of sets) {
    if (set.exercise.toLowerCase() === wanted && (before === undefined || set.date < before)) {
      days.set(set.date, [...(days.get(set.date) ?? []), set]);
    }
  }
  return [...days.keys()].sort().map((date) => days.get(date));
}

// The most recent session for an exercise before today, as { date, sets }, or null if there is none.
// sets: every saved set as { exercise, weight, reps, date }; dates are "YYYY-MM-DD".
export function lastSession(sets, exercise, today) {
  const wanted = exercise.trim().toLowerCase();
  const earlier = sets.filter((set) => set.exercise.toLowerCase() === wanted && set.date < today);
  if (earlier.length === 0) {
    return null;
  }
  const date = earlier.reduce((latest, set) => (set.date > latest ? set.date : latest), "");
  return { date, sets: earlier.filter((set) => set.date === date) };
}

// The weight you are working at today, which stays the same all session: what the coach suggested from your sessions
// before today (a lighter weight after a plateau), or startingWeight (the setup quiz's estimate, or null) when you have no earlier session.
// Sets logged today are left out on purpose, because one set at the top of the rep range would already say "add
// weight" for next time, while you still have sets to do at today's weight.
export function workingWeightToday(sets, exercise, today, experience, startingWeight, unit = "lb") {
  const sessions = recentSessions(sets, exercise, today);
  return sessions.length === 0 ? startingWeight : suggestForExercise(exercise, sessions, experience, daysSinceLastSession(sessions, today), unit).weight;
}

// For example "Last time (Oct 12): 185 × 8, 185 × 7".
export function lastTimeText(session) {
  const [year, month, day] = session.date.split("-").map(Number);
  const shortDate = new Date(year, month - 1, day).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const summary = session.sets.map((set) => `${set.weight} × ${set.reps}`).join(", ");
  return `Last time (${shortDate}): ${summary}`;
}
