// main.js — boots Duskline Lake Angler, owns the shared state, routes
// keyboard/mouse input, and runs the frame loop. One job per module:
// scene, species, cast-and-bite, fight, log/shop, day cycle, sound, HUD.

import { VIEW, drawScene, drawRipples, drawSplashes } from "./lake-scene.js";
import { SPECIES, drawFish, speciesById } from "./fish-species.js";
import {
  makeCast, startCharge, releaseCast, tryHook, tickCast,
  drawBobberAndLure, setMessage, spotOf,
} from "./cast-and-bite.js";
import { beginFight, tickFight, endFight, drawFight, drawTensionMeter } from "./reeling-fight.js";
import { makeLedger, recordCatch, tryBuy, drawLedgerRail, GEAR_TRACKS } from "./catch-log-shop.js";
import { makeDay, tickDay, blendedPalette, phaseOf, PHASE_HINTS } from "./day-cycle.js";
import {
  drawTopBar, drawSpotPicker, drawPowerMeter, drawMessageRibbon,
  drawCatchCard, drawHelpOverlay, drawDaySummary, drawPauseVeil, drawControlsHint,
} from "./hud-panels.js";
import { ensureAudio, setMuted, isMuted, sfx, startAmbience } from "./sound-synth.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

// Small seeded RNG so staged screenshot scenes are deterministic; normal
// play seeds from the clock.
function makeRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const stagedScene = params.get("scene");
const state = {
  time: 0,
  rand: makeRand(stagedScene ? 20261213 : (Date.now() % 2147483647)),
  day: makeDay(1),
  cast: makeCast(),
  fight: null,
  ledger: makeLedger(),
  gear: { rod: 0, line: 0, lure: 0 },
  rodBend: 0,
  ripples: [],
  drops: [],
  ambientFish: [],
  catchCard: null,
  paused: false,
  showHelp: false,
  holding: false,
  shopButtons: [],
  addRipple(x, size) {
    this.ripples.push({ x, size, age: 0, life: 1.5 });
  },
  addSplash(x, count, speed) {
    for (let i = 0; i < count; i++) {
      this.drops.push({
        x: x + (this.rand() - 0.5) * 36,
        y: VIEW.waterY,
        vx: (this.rand() - 0.5) * speed * 0.9,
        vy: -(40 + this.rand() * speed),
        r: 1.6 + this.rand() * 2.6,
      });
    }
  },
};

// Silhouettes cruising under the surface so the lake always feels alive.
for (let i = 0; i < 9; i++) {
  state.ambientFish.push({
    species: SPECIES[i % SPECIES.length],
    x: 320 + state.rand() * 600,
    y: VIEW.waterY + 46 + state.rand() * 190,
    dir: state.rand() < 0.5 ? -1 : 1,
    speed: 14 + state.rand() * 30,
    len: 44 + state.rand() * 62,
    phase: state.rand() * Math.PI * 2,
  });
}

function landCatch() {
  const caught = state.cast.hooked;
  recordCatch(state, caught, phaseOf(state.day).name, spotOf(state.cast).name);
  state.catchCard = { caught, age: 0 };
  state.cast.phase = "caught";
  state.cast.hooked = null;
  state.cast.approaching = null;
  state.fight = null;
  state.rodBend = 0;
  state.addSplash(356, 18, 200);
  sfx.splash(true);
  sfx.catchChime(Boolean(caught.species.trophy));
  sfx.coin();
}

function nextDay() {
  const keepGear = state.gear;
  const keepPurse = state.ledger.purse;
  state.day = makeDay(state.day.number + 1);
  state.ledger = makeLedger();
  state.ledger.purse = keepPurse;
  state.gear = keepGear;
  state.cast = makeCast();
  state.fight = null;
  state.catchCard = null;
  setMessage(state.cast, `Day ${state.day.number} dawns. The reeds are stirring…`, 4);
}

function pressAction() {
  ensureAudio();
  startAmbience();
  const cast = state.cast;
  if (state.showHelp) { state.showHelp = false; return; }
  if (cast.phase === "summary") { nextDay(); return; }
  if (cast.phase === "caught") {
    state.catchCard = null;
    cast.phase = "aim";
    return;
  }
  if (cast.phase === "aim") { startCharge(cast); return; }
  if (cast.phase === "waiting" || cast.phase === "bite") {
    if (tryHook(state) === "hooked") beginFight(state);
  }
}

function releaseAction() {
  if (state.cast.phase === "charging") releaseCast(state);
}

function buyTrack(trackId) {
  ensureAudio();
  const result = tryBuy(state, trackId);
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  if (result === "bought") {
    setMessage(state.cast, `${track.levels[state.gear[trackId]]} fitted — ${track.effect(state.gear[trackId])}.`, 3.5);
  } else if (result === "broke") {
    setMessage(state.cast, `Not enough in the purse for the next ${track.name.toLowerCase()} yet — catch and sell more fish.`, 3.5);
  } else {
    setMessage(state.cast, `Your ${track.name.toLowerCase()} is already the best on the lake.`, 3);
  }
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "enter") {
    event.preventDefault();
    state.holding = true;
    pressAction();
  } else if (key === "a" || key === "arrowleft") {
    if (state.cast.phase === "aim") state.cast.spotIndex = Math.max(0, state.cast.spotIndex - 1);
  } else if (key === "d" || key === "arrowright") {
    if (state.cast.phase === "aim") state.cast.spotIndex = Math.min(2, state.cast.spotIndex + 1);
  } else if (key === "1") buyTrack("rod");
  else if (key === "2") buyTrack("line");
  else if (key === "3") buyTrack("lure");
  else if (key === "p") state.paused = !state.paused;
  else if (key === "m") { ensureAudio(); setMuted(!isMuted()); }
  else if (key === "h") state.showHelp = !state.showHelp;
});
window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") {
    state.holding = false;
    releaseAction();
  }
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  const p = canvasPoint(event);
  const button = state.shopButtons.find(
    (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
  );
  if (button) { buyTrack(button.trackId); return; }
  if (p.x > VIEW.sceneRight) return;
  state.holding = true;
  pressAction();
});
window.addEventListener("pointerup", () => {
  state.holding = false;
  releaseAction();
});

function tickAmbient(dt) {
  for (const fish of state.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(state.time * 1.4 + fish.phase) * 6 * dt;
    if (fish.x < 330) fish.dir = 1;
    if (fish.x > VIEW.sceneRight - 40) fish.dir = -1;
  }
  for (const ripple of state.ripples) ripple.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  for (const drop of state.drops) {
    drop.vy += 520 * dt;
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
  }
  state.drops = state.drops.filter((d) => d.y < VIEW.waterY + 26);
}

function tick(dt) {
  state.time += dt;
  tickAmbient(dt);
  if (state.catchCard) state.catchCard.age += dt;
  if (state.cast.phase === "summary") return;

  const dayEvent = tickDay(state.day, dt);
  if (dayEvent === "phase") {
    setMessage(state.cast, PHASE_HINTS[phaseOf(state.day).id], 4);
  } else if (dayEvent === "end" && state.cast.phase !== "fight") {
    state.cast.phase = "summary";
    sfx.dayEnd();
    return;
  }

  tickCast(state, dt);
  if (state.cast.phase === "fight") {
    const outcome = tickFight(state, dt, state.holding);
    if (outcome === "landed") landCatch();
    else if (outcome) endFight(state, outcome);
  } else if (state.cast.phase !== "charging") {
    state.rodBend *= Math.pow(0.05, dt);
  }
}

function drawAmbientFish() {
  for (const fish of state.ambientFish) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.len, fish.dir, state.time * 4 + fish.phase, 0.2);
  }
}

function draw() {
  const palette = blendedPalette(state.day);
  drawScene(ctx, state, palette, state.time);
  drawAmbientFish();
  drawRipples(ctx, state.ripples);
  drawBobberAndLure(ctx, state);
  if (state.cast.phase === "fight") drawFight(ctx, state);
  drawSplashes(ctx, state.drops);
  drawTopBar(ctx, state);
  if (["aim", "charging", "caught"].includes(state.cast.phase)) drawSpotPicker(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawLedgerRail(ctx, state);
  drawMessageRibbon(ctx, state);
  drawCatchCard(ctx, state);
  drawDaySummary(ctx, state);
  drawHelpOverlay(ctx, state);
  drawPauseVeil(ctx, state);
  drawControlsHint(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) tick(dt);
  draw();
  requestAnimationFrame(frame);
}

// --- Staged scenes for screenshots: real game states, set up deterministically
// via ?scene=cover|bite|fight|shop so the maker can photograph the game.
function seedLedger(picks, purse) {
  for (const [id, weightKg, spotName, phaseName] of picks) {
    const species = speciesById(id);
    const value = Math.round(weightKg * species.valuePerKg * 100) / 100;
    recordCatch(state, { species, weightKg, value }, phaseName, spotName);
  }
  state.ledger.purse = purse;
}

const MIDDAY_LEDGER = [
  ["reed-darter", 0.62, "Reed Beds", "Dawn"],
  ["ember-perch", 1.18, "Open Shallows", "Golden Hour"],
  ["lantern-trout", 1.74, "Deep Drop-off", "Dusk"],
  ["mossback-carp", 3.1, "Open Shallows", "Golden Hour"],
  ["violet-pike", 2.36, "Deep Drop-off", "Dusk"],
  ["ember-perch", 0.94, "Open Shallows", "Dusk"],
  ["lantern-trout", 2.05, "Deep Drop-off", "Dusk"],
];

function stageScene(name) {
  state.staged = true; // frozen photograph: no pause veil over the frame
  state.time = 42;
  const cast = state.cast;

  if (name === "bite") {
    // Early morning, first fish of the day, basic tackle, Reed Beds.
    seedLedger([
      ["glass-minnow", 0.24, "Reed Beds", "Dawn"],
      ["reed-darter", 0.51, "Reed Beds", "Dawn"],
    ], 23.55);
    state.gear = { rod: 0, line: 0, lure: 0 };
    state.day.elapsed = 14;
    state.day.phaseIndex = 0;
    cast.spotIndex = 0;
    cast.phase = "bite";
    cast.bobberX = 408;
    cast.bobberDip = 15;
    cast.biteWindow = 0.8;
    cast.approaching = { x: 368, dir: 1 };
    cast.hooked = { species: speciesById("reed-darter"), weightKg: 0.68, value: 12.24 };
    setMessage(cast, "Pale dip = nibble, ignore it. THIS deep red plunge = REAL BITE — hook NOW!", 99);
  } else if (name === "shop") {
    // Dusk, upgraded tackle, and the trophy catch card over the scene,
    // with the spot picker, log and shop still in frame.
    seedLedger([
      ...MIDDAY_LEDGER,
      ["dusk-catfish", 4.42, "Deep Drop-off", "Dusk"],
      ["golden-bellfish", 1.86, "Deep Drop-off", "Dusk"],
    ], 118.4);
    state.gear = { rod: 2, line: 1, lure: 2 };
    state.day.elapsed = 146;
    state.day.phaseIndex = 3;
    cast.spotIndex = 2;
    cast.phase = "caught";
    const trophy = speciesById("golden-bellfish");
    state.catchCard = {
      caught: { species: trophy, weightKg: 1.86, value: 176.7 },
      age: 1,
    };
    setMessage(cast, "The Golden Bellfish — day earnings spent on gear made this catch possible.", 99);
  } else if (name === "fight") {
    seedLedger(MIDDAY_LEDGER, 64.2);
    state.gear = { rod: 1, line: 1, lure: 1 };
    state.day.elapsed = 104;
    state.day.phaseIndex = 2;
    cast.spotIndex = 2;
    // Mid-fight: a heavy Violet Pike running hard, needle in the orange.
    cast.phase = "fight";
    cast.bobberX = 795;
    cast.hooked = { species: speciesById("violet-pike"), weightKg: 3.42, value: 116.28 };
    beginFight(state);
    state.fight.distance = 0.68;
    state.fight.tension = 0.84;
    state.fight.stamina = 0.72;
    state.fight.jump = 0.18;
    state.fight.fishX = 668;
    state.fight.fishY = VIEW.waterY - 38;
    state.rodBend = 0.88;
    state.addRipple(668, 88);
    state.addSplash(668, 30, 240);
    state.paused = true;
    setMessage(cast, "Violet Pike is running — EASE OFF the reel or the line snaps!", 99);
  } else { // cover: a Lantern Trout leaping on the line, tension in the green
    seedLedger(MIDDAY_LEDGER, 64.2);
    state.gear = { rod: 1, line: 1, lure: 1 };
    state.day.elapsed = 104; // golden hour, warm light on the water
    state.day.phaseIndex = 2;
    cast.spotIndex = 2;
    cast.phase = "fight";
    cast.bobberX = 795;
    cast.hooked = { species: speciesById("lantern-trout"), weightKg: 2.31, value: 69.3 };
    beginFight(state);
    state.fight.distance = 0.52;
    state.fight.tension = 0.58;
    state.fight.stamina = 0.46;
    state.fight.jump = 0.42;
    state.fight.fishX = 612;
    state.fight.fishY = VIEW.waterY - 92;
    state.rodBend = 0.64;
    state.addRipple(612, 80);
    state.addSplash(612, 30, 230);
    // Freeze the staged instant so the photograph is exact.
    state.paused = true;
    setMessage(cast, "Lantern Trout on the line — feather the reel, keep tension in the green!", 99);
  }
  if (name === "bite" || name === "shop") state.paused = true;
  // Age the splash droplets a quarter second so they hang in the air
  // under the leaping fish instead of sitting on the surface line.
  for (const drop of state.drops) {
    drop.x += drop.vx * 0.25;
    drop.y += drop.vy * 0.25 + 0.5 * 520 * 0.25 * 0.25;
  }
}

if (stagedScene) {
  // Photograph mode: the canvas fills the frame exactly, no page caption.
  document.getElementById("caption").style.display = "none";
  document.getElementById("stage").style.padding = "0";
  canvas.style.width = "100vw";
  canvas.style.borderRadius = "0";
  stageScene(stagedScene);
}
else setMessage(state.cast, "Dawn on Duskline Lake. Pick a spot, hold SPACE to charge your first cast.", 5);

requestAnimationFrame(frame);
