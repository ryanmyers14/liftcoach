// Pounds or kilograms. Everything the app saves stays in pounds, so history, goals, maxes, and backups never change when
// you switch; weights are only converted when they are shown or typed. The coach, warmups, maxes, and goals work in your own
// unit with that unit's own steps (add 2.5 kg, not 2.27 kg), so a suggestion is always a number you can put on a bar.

export const LB_PER_KG = 2.2046226218;

// Per unit: the jump the coach adds to an upper-body or a lower-body lift, the plate step weights are rounded to, a finer
// step for light lifts (and the weight below which it is used), the heaviest lift the app accepts, and the bodyweight range.
export const UNITS = {
  lb: { name: "lb", upperStep: 5, lowerStep: 10, plate: 5, fineStep: 2.5, fineBelow: 100, maxWeight: 1500, minBodyweight: 50, maxBodyweight: 700 },
  kg: { name: "kg", upperStep: 2.5, lowerStep: 5, plate: 2.5, fineStep: 1.25, fineBelow: 45, maxWeight: 680, minBodyweight: 23, maxBodyweight: 317 },
};

// Anything that is not "kg" counts as pounds, so a damaged saved setting falls back to the default.
export const unitOf = (setting) => (setting === "kg" ? "kg" : "lb");

const round2 = (number) => Math.round(number * 100) / 100;

// Saved pounds to the unit you are using, kept to two decimals. Two decimals in kilograms always survives the trip
// through pounds (which are saved to two decimals) unchanged, so 60 kg comes back as 60.
export function toUnit(pounds, unit) {
  return unit === "kg" ? round2(pounds / LB_PER_KG) : pounds;
}

// A weight typed in your unit to the pounds that get saved.
export function toPounds(value, unit) {
  return unit === "kg" ? round2(value * LB_PER_KG) : value;
}

// 62.5 -> "62.5", 60 -> "60", 61.2300001 -> "61.23": the number without trailing zeros.
export const amountText = (value) => String(Number(value.toFixed(2)));

// Saved pounds as text in your unit: "135 lb" or "61.23 kg".
export function weightText(pounds, unit) {
  const shown = unitOf(unit);
  return `${amountText(toUnit(pounds, shown))} ${shown}`;
}

// A heavier weight than `weight` by about `add`, for a suggestion or a goal. In pounds it is simply weight + add. In kilograms
// it snaps to a plate step you can load (a 61.23 kg set, converted from 135 lb, plus 2.5 becomes 62.5, not 63.73), and is
// always heavier than `weight`.
export function stepUp(weight, add, unit) {
  const plain = round2(weight + add);
  if (unitOf(unit) !== "kg") {
    return plain;
  }
  const snapped = roundToPlate(plain, "kg");
  return snapped > weight ? snapped : round2(snapped + UNITS.kg.plate);
}

// Rounds a weight in your unit to the nearest plate step, never below one step.
export function roundToPlate(value, unit) {
  const { plate } = UNITS[unitOf(unit)];
  return Math.max(plate, Math.round(value / plate) * plate);
}
