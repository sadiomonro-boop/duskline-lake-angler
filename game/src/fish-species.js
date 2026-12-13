// fish-species.js — the lake's original species: shapes, colours, weights,
// values, and which spot / time of day each one favours.

export const SPOTS = [
  { id: "reeds",    name: "Reed Beds",    hint: "small, quick fish hide here",   castX: 400 },
  { id: "shallows", name: "Open Shallows", hint: "steady biters, honest sizes",  castX: 590 },
  { id: "deep",     name: "Deep Drop-off", hint: "slow, heavy, worth the wait",  castX: 795 },
];

export const PHASES = [
  { id: "dawn",   name: "Dawn",        skyTop: "#3a4a7d", skyLow: "#f2a56b", sun: "#ffd9a0", water: "#2c4a6e", glow: 0.55 },
  { id: "midday", name: "Midday",      skyTop: "#4a86c8", skyLow: "#bfe0f2", sun: "#fff3c4", water: "#2e6b8a", glow: 0.25 },
  { id: "golden", name: "Golden Hour", skyTop: "#4b3f7d", skyLow: "#ff9e5e", sun: "#ffb35c", water: "#33456e", glow: 0.8 },
  { id: "dusk",   name: "Dusk",        skyTop: "#2b2a55", skyLow: "#e86a7a", sun: "#ff8a6b", water: "#26365c", glow: 0.95 },
  { id: "night",  name: "Nightfall",   skyTop: "#141a38", skyLow: "#4a4a7d", sun: "#e8ecff", water: "#1c2a4a", glow: 0.7 },
];

// weightKg: [min, max]; valuePerKg in dollars; fight: how hard it pulls (0..1);
// spots/phases: affinity multipliers used when a fish decides to bite.
export const SPECIES = [
  {
    id: "glass-minnow", name: "Glass Minnow", shape: "slim",
    body: "#bfe3e8", belly: "#eefbfd", fin: "#7fb8c4", stripe: "#5d97a8",
    weightKg: [0.08, 0.35], valuePerKg: 14, fight: 0.12, rarity: 1.0,
    spots: { reeds: 3.0, shallows: 1.4, deep: 0.3 },
    phases: { dawn: 1.6, midday: 1.4, golden: 1.0, dusk: 0.7, night: 0.3 },
    note: "See-through and gone in a blink.",
  },
  {
    id: "reed-darter", name: "Reed Darter", shape: "slim",
    body: "#7fae5a", belly: "#dce8b8", fin: "#55763c", stripe: "#3f5c2c",
    weightKg: [0.2, 0.8], valuePerKg: 18, fight: 0.25, rarity: 0.9,
    spots: { reeds: 3.2, shallows: 0.8, deep: 0.15 },
    phases: { dawn: 1.8, midday: 1.0, golden: 1.2, dusk: 0.8, night: 0.2 },
    note: "Darts between the stems like a green needle.",
  },
  {
    id: "ember-perch", name: "Ember Perch", shape: "deep",
    body: "#e07b39", belly: "#ffd9a8", fin: "#b34f22", stripe: "#8f3a18",
    weightKg: [0.4, 1.6], valuePerKg: 22, fight: 0.38, rarity: 0.85,
    spots: { reeds: 1.2, shallows: 2.6, deep: 0.7 },
    phases: { dawn: 1.0, midday: 1.2, golden: 1.9, dusk: 1.4, night: 0.4 },
    note: "Copper sides that catch the last light.",
  },
  {
    id: "lantern-trout", name: "Lantern Trout", shape: "trout",
    body: "#7fa8d4", belly: "#f7ecd2", fin: "#4a6f9e", stripe: "#ffe9a8",
    weightKg: [0.7, 2.6], valuePerKg: 30, fight: 0.52, rarity: 0.6,
    spots: { reeds: 0.4, shallows: 1.6, deep: 1.8 },
    phases: { dawn: 1.5, midday: 0.6, golden: 1.6, dusk: 2.0, night: 0.9 },
    note: "Pale spots glow faintly at dusk.",
  },
  {
    id: "mossback-carp", name: "Mossback Carp", shape: "deep",
    body: "#6b7a4a", belly: "#d8d2a8", fin: "#4a5634", stripe: "#39432a",
    weightKg: [1.2, 4.5], valuePerKg: 16, fight: 0.6, rarity: 0.55,
    spots: { reeds: 1.4, shallows: 1.8, deep: 1.2 },
    phases: { dawn: 1.2, midday: 1.4, golden: 1.0, dusk: 1.0, night: 0.8 },
    note: "Slow, strong, and older than the dock.",
  },
  {
    id: "violet-pike", name: "Violet Pike", shape: "pike",
    body: "#6a5aa8", belly: "#cfc4ee", fin: "#463a7d", stripe: "#2e2660",
    weightKg: [1.0, 4.0], valuePerKg: 34, fight: 0.78, rarity: 0.38,
    spots: { reeds: 0.8, shallows: 1.0, deep: 2.4 },
    phases: { dawn: 0.9, midday: 0.5, golden: 1.3, dusk: 2.1, night: 1.2 },
    note: "A violet shadow with a temper.",
  },
  {
    id: "dusk-catfish", name: "Dusk Catfish", shape: "catfish",
    body: "#4a4a68", belly: "#a8a8c4", fin: "#32324a", stripe: "#23233a",
    weightKg: [1.8, 6.5], valuePerKg: 26, fight: 0.85, rarity: 0.3,
    spots: { reeds: 0.3, shallows: 0.7, deep: 2.8 },
    phases: { dawn: 0.5, midday: 0.3, golden: 1.0, dusk: 2.2, night: 2.6 },
    note: "Whiskers first, questions later.",
  },
  {
    id: "golden-bellfish", name: "Golden Bellfish", shape: "deep",
    body: "#f2b83c", belly: "#fff0bc", fin: "#d98a1e", stripe: "#b86e10",
    weightKg: [0.9, 2.2], valuePerKg: 95, fight: 0.66, rarity: 0.07,
    spots: { reeds: 0.7, shallows: 1.0, deep: 1.6 },
    phases: { dawn: 1.0, midday: 0.5, golden: 2.6, dusk: 2.0, night: 0.6 },
    note: "The trophy. It rings faintly when it jumps.",
    trophy: true,
  },
];

export function speciesById(id) {
  return SPECIES.find((sp) => sp.id === id) || SPECIES[0];
}

// Weighted pick: spot and phase bend the odds, lure level lifts the rare end.
export function pickSpecies(spotId, phaseId, lureLevel, rand) {
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const rareBoost = sp.rarity < 0.4 ? 1 + lureLevel * 0.9 : 1 + lureLevel * 0.15;
    const w = sp.rarity * (sp.spots[spotId] ?? 0.2) * (sp.phases[phaseId] ?? 0.5) * rareBoost;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(species, rand) {
  const [lo, hi] = species.weightKg;
  // Skew toward the small end; the big ones should feel earned.
  const t = Math.pow(rand(), 1.45);
  const weight = lo + (hi - lo) * t;
  const value = Math.round(weight * species.valuePerKg * 100) / 100;
  return { species, weightKg: Math.round(weight * 100) / 100, value };
}

// Draw one fish centred at (x, y), `len` pixels nose-to-tail, facing +x when
// dir is 1. `flop` bends the body for jumps and the catch card.
export function drawFish(ctx, species, x, y, len, dir = 1, flop = 0, alpha = 1) {
  const h = len * (species.shape === "deep" ? 0.42 : species.shape === "pike" ? 0.2 : 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(flop) * len * 0.06;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.58, -h * 0.62 + bend);
  ctx.lineTo(-len * 0.52, 0);
  ctx.lineTo(-len * 0.58, h * 0.62 + bend);
  ctx.closePath();
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 0.58, -len * 0.2, -h * 0.34);
  ctx.quadraticCurveTo(-len * 0.42, -h * 0.12, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.42, h * 0.12, -len * 0.2, h * 0.34);
  ctx.quadraticCurveTo(len * 0.18, h * 0.58, len * 0.5, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.78, -len * 0.24, -h * 0.36);
  ctx.closePath();
  ctx.fill();

  // Markings: bars for perch/carp, spots for trout, plain sheen otherwise.
  ctx.save();
  ctx.clip();
  if (species.id === "ember-perch" || species.id === "mossback-carp" || species.id === "golden-bellfish") {
    ctx.fillStyle = species.stripe;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) {
      const bx = len * (0.22 - i * 0.16);
      ctx.fillRect(bx, -h / 2, len * 0.055, h);
    }
  } else if (species.id === "lantern-trout") {
    ctx.fillStyle = species.stripe;
    for (let i = 0; i < 9; i++) {
      const sx = len * (0.3 - (i % 5) * 0.15);
      const sy = -h * 0.28 + Math.floor(i / 5) * h * 0.34 + (i % 2) * 3;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, len * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = species.stripe;
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = Math.max(1.5, len * 0.02);
    ctx.beginPath();
    ctx.moveTo(len * 0.42, -h * 0.05);
    ctx.quadraticCurveTo(0, h * 0.08, -len * 0.4, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.14);
  ctx.quadraticCurveTo(len * 0.02, h * 0.5, -len * 0.08, h * 0.42);
  ctx.quadraticCurveTo(len * 0.04, h * 0.2, len * 0.16, h * 0.14);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,26,44,0.45)";
  ctx.lineWidth = Math.max(1.2, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#141a2c";
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.12, Math.max(2, len * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(len * 0.375, -h * 0.16, Math.max(0.8, len * 0.011), 0, Math.PI * 2);
  ctx.fill();

  if (species.shape === "catfish") {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.4, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, s * h * 0.06);
      ctx.quadraticCurveTo(len * 0.66, s * h * 0.3, len * 0.6, s * h * 0.52);
      ctx.stroke();
    }
  }
  ctx.restore();
}
