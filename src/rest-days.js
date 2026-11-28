// Rest days you marked yourself with the Rest day button. A rest day is a date saved as "YYYY-MM-DD".
// It does not move the program on (only logging a set or skipping does), it does not end the streak,
// and a day you trained anyway counts as trained, not as rest.

const pad = (number) => String(number).padStart(2, "0");

const dateString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// True for a real calendar date written as "YYYY-MM-DD" (so "2026-13-45" and "tomorrow" are not).
export function isRestDateText(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const real = new Date(year, month - 1, day);
  return real.getFullYear() === year && real.getMonth() === month - 1 && real.getDate() === day;
}

export const withRestDate = (restDates, date) => (restDates.includes(date) ? restDates : [...restDates, date]);

export const withoutRestDate = (restDates, date) => restDates.filter((restDate) => restDate !== date);

// How many different days marked as rest fall in the week (Sunday to Saturday, like the Calendar) that
// contains today. A day with sets logged on it is not counted, because that day was trained, and neither is a
// skipped day, which the Calendar shows as skipped.
export function restDaysThisWeek({ restDates, setDates, skipDates = [], today }) {
  const [year, month, day] = today.split("-").map(Number);
  const sunday = new Date(year, month - 1, day - new Date(year, month - 1, day).getDay());
  const saturday = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 6);
  const first = dateString(sunday);
  const last = dateString(saturday);
  const notRest = new Set([...setDates, ...skipDates]);
  return new Set(restDates.filter((date) => date >= first && date <= last && !notRest.has(date))).size;
}
