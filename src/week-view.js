// The "This week" strip: the seven days from Sunday to Saturday around today, each marked with what happened.
// Dates are "YYYY-MM-DD" strings, the same form the rest of the app saves.

import { isTrainingDate } from "./schedule.js";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (number) => String(number).padStart(2, "0");

const dateString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// What each mark means, for the short text in a box and the sentence a screen reader hears.
export const WEEK_MARKS = {
  trained: { short: "Done", words: "trained" },
  skipped: { short: "Skip", words: "skipped" },
  rest: { short: "Rest", words: "rest day" },
  planned: { short: "Plan", words: "planned" },
  missed: { short: "Missed", words: "nothing logged" },
  off: { short: "Off", words: "off day" },
};

// The seven days of the week that contains today. Each is { date, weekday, dayOfMonth, status, planned, training, isToday }.
// status: "trained" (sets logged), "skipped", "rest" (marked as a rest day), "planned" (a training day still to come, or
// today before you have lifted), "missed" (a training day that passed with nothing logged), or "off" (not a training day).
// A day with sets wins over a skip, and a skip wins over a rest mark, like the Calendar. trainingDaysSince is the date
// the training weekdays last changed; earlier days are never "missed". plannedName(date) gives the workout planned for
// a date or null; planned is that name on a planned day.
export function weekDays({ today, setDates, skips, restDates, trainingDays, trainingDaysSince, plannedName = () => null }) {
  const [year, month, day] = today.split("-").map(Number);
  const sunday = new Date(year, month - 1, day - new Date(year, month - 1, day).getDay());
  const trained = new Set(setDates);
  const skipped = new Set(skips.map((skip) => (typeof skip === "string" ? skip : skip.date)));
  const rest = new Set(restDates);

  return WEEKDAYS.map((weekday, index) => {
    const date = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index);
    const text = dateString(date);
    const training = isTrainingDate(text, trainingDays) && (trainingDaysSince === undefined || text >= trainingDaysSince || text >= today);
    let status = "off";
    if (trained.has(text)) {
      status = "trained";
    } else if (skipped.has(text)) {
      status = "skipped";
    } else if (rest.has(text)) {
      status = "rest";
    } else if (training) {
      status = text >= today ? "planned" : "missed";
    }
    return { date: text, weekday, dayOfMonth: date.getDate(), status, planned: status === "planned" ? plannedName(text) : null, training, isToday: text === today };
  });
}

const plural = (count, singular) => `${count} ${singular}${count === 1 ? "" : "s"}`;

// The line under the strip, such as "3 of 5 planned days trained this week · 1 rest day". hasProgram is false when no
// training weekdays are set, so there is no plan to count against.
export function weekSummary(days, hasProgram) {
  const trainedDays = days.filter((day) => day.status === "trained");
  const planned = days.filter((day) => day.training).length;
  const onPlan = trainedDays.filter((day) => day.training).length;
  const extra = trainedDays.length - onPlan;
  let text;
  if (hasProgram && planned > 0) {
    text = `${onPlan} of ${planned} planned days trained this week${extra > 0 ? ` (+${extra} extra)` : ""}`;
  } else {
    text = trainedDays.length === 0 ? "No days trained yet this week" : `${plural(trainedDays.length, "day")} trained this week`;
  }
  const restCount = days.filter((day) => day.status === "rest").length;
  return restCount > 0 ? `${text} · ${plural(restCount, "rest day")}` : text;
}
