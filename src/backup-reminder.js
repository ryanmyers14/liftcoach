// The backup reminder: how long since you last tapped Export data, and when to nudge you to back up.
// Your history lives only in this browser, so a lost phone or cleared browser would lose it. The app can only know it
// started the download, not that you kept the file. Dates are "YYYY-MM-DD" strings, as everywhere else in the app.

import { isRestDateText } from "./rest-days.js";

// The nudge needs at least this many logged sets, so a brand-new account is not nagged.
const NUDGE_MIN_SETS = 5;
// It shows when you have never backed up, or the last backup is this many days old or more.
const NUDGE_AFTER_DAYS = 14;

const toDay = (date) => {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
};

// Whole days from the last backup to today, or null when there is no backup, its date cannot be read, or it is in the
// future (a clock that was set back), so the reminder falls back to "never" instead of showing nonsense.
export function daysSinceBackup(lastBackup, today) {
  if (!isRestDateText(lastBackup)) {
    return null;
  }
  const days = toDay(today) - toDay(lastBackup);
  return Number.isInteger(days) && days >= 0 ? days : null;
}

// The line next to Export data: days is the result of daysSinceBackup.
export function backupStatusText(days) {
  if (days === null) {
    return "Last backup: never";
  }
  if (days === 0) {
    return "Last backup: today";
  }
  return `Last backup: ${days} ${days === 1 ? "day" : "days"} ago`;
}

// closedOn is the day you tapped Close on the nudge: it stays hidden for the rest of that day and comes back tomorrow.
export function shouldNudge(days, setCount, closedOn = null, today = null) {
  const due = Number.isInteger(setCount) && setCount >= NUDGE_MIN_SETS && (days === null || days >= NUDGE_AFTER_DAYS);
  return due && !(closedOn !== null && closedOn === today);
}

export function nudgeText(days) {
  const history = days === null ? "You haven't backed up yet." : `You haven't backed up in ${days} days.`;
  return `${history} Back up now so a lost phone doesn't lose your training.`;
}
