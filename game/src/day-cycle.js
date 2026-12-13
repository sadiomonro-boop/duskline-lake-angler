// day-cycle.js — one fishing day: dawn to nightfall in three minutes.
// The phase drives the palette (lake-scene) and which species bite.

import { PHASES } from "./fish-species.js";

export const DAY_SECONDS = 180;

export function makeDay(dayNumber) {
  return {
    number: dayNumber,
    elapsed: 0,
    phaseIndex: 0,
    phaseBlend: 0, // 0..1 toward the next phase, for smooth sky shifts
    finished: false,
  };
}

// What the hour means for the fishing, shown when the phase turns.
export const PHASE_HINTS = {
  dawn: "Dawn — Reed Darters and Glass Minnows stir in the reeds.",
  midday: "Midday — Mossback Carp cruise the shallows in the bright water.",
  golden: "Golden Hour — Ember Perch light up, and something golden may ring.",
  dusk: "Dusk — Lantern Trout and Violet Pike wake in the deep.",
  night: "Nightfall — Dusk Catfish own the drop-off now. Last casts!",
};

export function phaseOf(day) {
  return PHASES[day.phaseIndex];
}

export function nextPhaseOf(day) {
  return PHASES[Math.min(PHASES.length - 1, day.phaseIndex + 1)];
}

// Advance the clock; returns "phase" when the phase just changed,
// "end" when the day runs out, otherwise null.
export function tickDay(day, dt) {
  if (day.finished) return null;
  day.elapsed += dt;
  const slice = DAY_SECONDS / PHASES.length;
  const index = Math.min(PHASES.length - 1, Math.floor(day.elapsed / slice));
  day.phaseBlend = Math.min(1, Math.max(0, (day.elapsed - index * slice) / slice - 0.72) / 0.28);
  if (day.elapsed >= DAY_SECONDS) {
    day.finished = true;
    return "end";
  }
  if (index !== day.phaseIndex) {
    day.phaseIndex = index;
    return "phase";
  }
  return null;
}

export function dayClockLabel(day) {
  const totalMinutes = 6 * 60 + (day.elapsed / DAY_SECONDS) * 13.5 * 60; // 06:00 → 19:30
  const hh = Math.floor(totalMinutes / 60);
  const mm = Math.floor(totalMinutes % 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function dayProgress(day) {
  return Math.min(1, day.elapsed / DAY_SECONDS);
}

// Blend two hex colours; used to cross-fade sky and water between phases.
export function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function blendedPalette(day) {
  const now = phaseOf(day);
  const next = nextPhaseOf(day);
  const t = day.phaseBlend;
  return {
    skyTop: mixHex(now.skyTop, next.skyTop, t),
    skyLow: mixHex(now.skyLow, next.skyLow, t),
    sun: mixHex(now.sun, next.sun, t),
    water: mixHex(now.water, next.water, t),
    glow: now.glow + (next.glow - now.glow) * t,
    phaseName: now.name,
  };
}
