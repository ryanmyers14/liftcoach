// Reads a number a person typed into a field. Only plain numbers like 135, 2.5 or .5 count, so the result is
// NaN for blank text, words, negatives, and forms JavaScript's Number() would quietly accept: 0x10 (16),
// 1e2 (100), and Infinity.
export function parseNumber(text) {
  const trimmed = text.trim();
  return /^(\d+(\.\d*)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : NaN;
}

// Reads a typed weight the same way, kept to two decimals so a long decimal is not saved and shown in full.
// Two decimals is finer than any plate, so nothing real is lost.
export function parseWeight(text) {
  return Math.round(parseNumber(text) * 100) / 100;
}

// The heaviest lift weight the app accepts, in pounds.
export const MAX_WEIGHT = 1500;

// True for a number a lift weight or goal could really be: above 0 and no more than MAX_WEIGHT.
export function isSavedLiftWeight(value) {
  return Number.isFinite(value) && value > 0 && value <= MAX_WEIGHT;
}

// The most reps the app accepts in one set.
export const MAX_REPS_PER_SET = 100;

// True for a rep count the log form could have saved: a whole number from 1 to MAX_REPS_PER_SET.
export function isSavedRepCount(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_REPS_PER_SET;
}
