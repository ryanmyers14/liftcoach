// Export and import of everything the app saves in the browser, so a lost phone or a cleared
// browser does not lose your training history. A backup is a JSON file:
// { app: "liftcoach", version: 1, exportedAt, data: { "<storage key>": <saved value> } }.
// The Light/Dark choice is a per-device setting and is not part of a backup.

import { isSavedBodyweight, isSavedGoalDate, isSavedGoalWeight } from "./bodyweight.js";
import { isSavedMax } from "./maxes.js";
import { isSavedLiftWeight, isSavedRepCount } from "./numbers.js";
import { isRestDateText } from "./rest-days.js";

const BACKUP_APP = "liftcoach";
const BACKUP_VERSION = 1;

const isList = (value) => Array.isArray(value);
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

// A saved set has to be one the log form could have saved, so a weight or rep count that no one could lift never
// reaches the coach or the screen (1e308 lb would show as "e+308" everywhere).
export const isSavedSet = (set) =>
  isObject(set) && typeof set.exercise === "string" && set.exercise.trim() !== "" && isSavedLiftWeight(set.weight) && isSavedRepCount(set.reps) && typeof set.date === "string";

// The storage keys the app uses, each with a check that a backup's value has the right shape.
// A value that fails its check would crash the app after an import, so the whole file is refused.
const SHAPES = {
  liftcoach_sets_v1: (value) => isList(value) && value.every(isSavedSet),
  liftcoach_profile_v1: isObject,
  liftcoach_swaps_v1: isObject,
  liftcoach_saved_swaps_v1: isObject,
  liftcoach_goals_v1: (value) => isObject(value) && Object.values(value).every(isSavedLiftWeight),
  liftcoach_maxes_v1: (value) => isList(value) && value.every(isSavedMax),
  liftcoach_skips_v1: isList,
  liftcoach_short_days_v1: (value) => isObject(value) && Object.values(value).every(isNumber),
  liftcoach_recovery_dates_v1: isList,
  liftcoach_recovery_checks_v1: isObject,
  liftcoach_rest_dates_v1: (value) => isList(value) && value.every(isRestDateText),
  liftcoach_bodyweight_v1: (value) => isList(value) && value.every(isSavedBodyweight),
  liftcoach_bodyweight_goal_v1: isSavedGoalWeight,
  liftcoach_bodyweight_goal_date_v1: isSavedGoalDate,
};

const BACKUP_KEYS = Object.keys(SHAPES);

// storage: anything with getItem (the browser's localStorage). Returns the object to save as a file.
export function buildBackup(storage, exportedAt) {
  const data = {};
  for (const key of BACKUP_KEYS) {
    const saved = storage.getItem(key);
    if (saved === null) {
      continue;
    }
    try {
      data[key] = JSON.parse(saved);
    } catch {
      // A value that is not valid JSON would not load in the app either, so it is left out.
    }
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt, data };
}

export function backupFileName(today) {
  return `liftcoach-backup-${today}.json`;
}

// text: the contents of a chosen file. Returns { ok: true, data, exportedAt } with only the keys
// the app knows, or { ok: false, message } saying in plain words why the file was refused.
export function parseBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    return { ok: false, message: "That file is not a LiftCoach backup. Pick a file you exported from LiftCoach." };
  }
  if (!isObject(backup) || backup.app !== BACKUP_APP || !isObject(backup.data)) {
    return { ok: false, message: "That file is not a LiftCoach backup. Pick a file you exported from LiftCoach." };
  }
  if (backup.version !== BACKUP_VERSION) {
    return { ok: false, message: "That backup comes from a different version of LiftCoach, so it cannot be loaded here." };
  }

  const data = {};
  for (const key of BACKUP_KEYS) {
    if (backup.data[key] === undefined) {
      continue;
    }
    if (!SHAPES[key](backup.data[key])) {
      return { ok: false, message: "That backup has damaged data in it, so nothing was changed." };
    }
    data[key] = backup.data[key];
  }
  if (Object.keys(data).length === 0) {
    return { ok: false, message: "That backup has no LiftCoach data in it, so nothing was changed." };
  }
  return { ok: true, data, exportedAt: typeof backup.exportedAt === "string" ? backup.exportedAt : null };
}

// The date a backup was made, as "YYYY-MM-DD" in your own time zone, from the timestamp the file records (an export
// at 9:30 pm has a UTC date that is already tomorrow). A plain date is used as it is. Null for anything that is not a
// real date between 2000 and 2100, so a hand-edited file never puts nonsense in the question.
export function backupMadeOn(exportedAt) {
  if (typeof exportedAt !== "string") {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(exportedAt)) {
    return isRestDateText(exportedAt) && exportedAt >= "2000" && exportedAt < "2101" ? exportedAt : null;
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(exportedAt)) {
    return null;
  }
  const when = new Date(exportedAt);
  if (Number.isNaN(when.getTime()) || when.getFullYear() < 2000 || when.getFullYear() > 2100) {
    return null;
  }
  const pad = (number) => String(number).padStart(2, "0");
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
}

// Replaces everything the app has saved with the backup's data. Keys the backup does not have are
// cleared, so the device ends up exactly as it was when the backup was made.
export function applyBackup(storage, data) {
  for (const key of BACKUP_KEYS) {
    storage.removeItem(key);
  }
  for (const key of BACKUP_KEYS) {
    if (data[key] !== undefined) {
      storage.setItem(key, JSON.stringify(data[key]));
    }
  }
}
