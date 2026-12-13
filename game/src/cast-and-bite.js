// cast-and-bite.js — aiming, the power cast, the bobber, and the reading
// game: pale nibbles you must ignore versus the one real bite you hook.

import { VIEW, rodTip } from "./lake-scene.js";
import { SPOTS, pickSpecies, rollCatch } from "./fish-species.js";
import { phaseOf } from "./day-cycle.js";
import { sfx } from "./sound-synth.js";

export function makeCast() {
  return {
    phase: "aim", // aim | charging | flying | waiting | bite | fight | caught | summary
    spotIndex: 1,
    power: 0,
    powerDir: 1,
    lure: { x: 0, y: 0, vx: 0, vy: 0 },
    bobberX: 0,
    bobberDip: 0,      // pixels the bobber is pulled under
    waitTimer: 0,
    nibbleTimer: 0,
    nibblesLeft: 0,
    biteWindow: 0,     // seconds left to hook the real bite
    approaching: null, // the fish nosing toward the bobber
    hooked: null,      // { species, weightKg, value } once hooked
    message: "",
    messageTimer: 0,
  };
}

export function spotOf(cast) {
  return SPOTS[cast.spotIndex];
}

// Where a cast of this power lands: the spot's water, pushed further by a
// better rod and by a fuller power meter.
export function castLandingX(cast, gear) {
  const spot = spotOf(cast);
  return spot.castX + (cast.power - 0.55) * 190 + gear.rod * 26;
}

export function startCharge(cast) {
  if (cast.phase !== "aim") return false;
  cast.phase = "charging";
  cast.power = 0;
  cast.powerDir = 1;
  return true;
}

export function releaseCast(state) {
  const cast = state.cast;
  if (cast.phase !== "charging") return;
  const tip = rodTip(state);
  const targetX = Math.min(VIEW.sceneRight - 40, Math.max(330, castLandingX(cast, state.gear)));
  const flight = 0.85 + cast.power * 0.45;
  cast.lure = {
    x: tip.x,
    y: tip.y,
    vx: (targetX - tip.x) / flight,
    vy: (VIEW.waterY - tip.y) / flight - 0.5 * 620 * flight,
  };
  cast.phase = "flying";
  state.rodBend = 0.25;
  sfx.castWhoosh();
}

// How well the cast was judged: the sweet spot is a full-but-not-wild cast.
export function castQuality(power) {
  const off = Math.abs(power - 0.55);
  if (off < 0.09) return "perfect";
  if (off < 0.24) return "good";
  return "wild";
}

function landLure(state) {
  const cast = state.cast;
  cast.phase = "waiting";
  cast.bobberX = cast.lure.x;
  cast.bobberDip = 0;
  const quality = castQuality(cast.power);
  cast.waitTimer = 1.6 + state.rand() * 2.6 - state.gear.lure * 0.35
    - (quality === "perfect" ? 0.9 : quality === "wild" ? -0.7 : 0);
  cast.nibblesLeft = Math.floor(state.rand() * 3); // 0..2 fakes before the real one
  cast.nibbleTimer = 0.9 + state.rand() * 1.4;
  cast.approaching = null;
  state.addRipple(cast.bobberX, 46);
  state.addSplash(cast.bobberX, 7, 90);
  sfx.plop();
  setMessage(cast, quality === "perfect"
    ? "Perfect cast, right in the sweet water! Watch for the deep red plunge…"
    : "Watch the bobber… pale dips are nibbles. Hook only the deep red plunge!");
}

export function setMessage(cast, text, seconds = 4) {
  cast.message = text;
  cast.messageTimer = seconds;
}

// Returns "hooked" when the player hooks inside the real-bite window.
export function tryHook(state) {
  const cast = state.cast;
  if (cast.phase === "bite") {
    cast.phase = "fight";
    sfx.hookSet();
    sfx.splash(true);
    state.addSplash(cast.bobberX, 16, 170);
    setMessage(cast, `Hooked! Feather the reel — hold to gain line, release when it runs.`, 4);
    return "hooked";
  }
  if (cast.phase === "waiting") {
    // Struck at a nibble (or at nothing): the fish spooks, cast again.
    cast.phase = "aim";
    cast.approaching = null;
    sfx.splash(false);
    setMessage(cast, "Too soon — that was only a nibble. The fish spooked. Cast again.", 3.5);
    return "spooked";
  }
  return null;
}

function beginRealBite(state) {
  const cast = state.cast;
  const species = pickSpecies(spotOf(cast).id, phaseOf(state.day).id, state.gear.lure, state.rand);
  cast.hooked = rollCatch(species, state.rand);
  cast.phase = "bite";
  cast.biteWindow = Math.max(0.55, 1.05 - species.fight * 0.45);
  cast.bobberDip = 15;
  state.addRipple(cast.bobberX, 74);
  state.addSplash(cast.bobberX, 10, 130);
  sfx.realBite();
  setMessage(cast, "REAL BITE — the bobber plunged red! Hook it NOW (Space / click)!", 2);
}

export function tickCast(state, dt) {
  const cast = state.cast;
  if (cast.messageTimer > 0) cast.messageTimer -= dt;

  if (cast.phase === "charging") {
    cast.power += cast.powerDir * dt * 1.15;
    if (cast.power >= 1) { cast.power = 1; cast.powerDir = -1; }
    if (cast.power <= 0) { cast.power = 0; cast.powerDir = 1; }
    state.rodBend = 0.15 + cast.power * 0.55;
  }

  if (cast.phase === "flying") {
    cast.lure.vy += 620 * dt;
    cast.lure.x += cast.lure.vx * dt;
    cast.lure.y += cast.lure.vy * dt;
    if (cast.lure.y >= VIEW.waterY && cast.lure.vy > 0) landLure(state);
  }

  if (cast.phase === "waiting") {
    cast.bobberDip *= Math.pow(0.02, dt); // ease back to the surface
    cast.waitTimer -= dt;
    // A shadow slides in under the bobber before anything happens.
    if (!cast.approaching && cast.waitTimer < 1.7) {
      cast.approaching = { x: cast.bobberX + (state.rand() < 0.5 ? -150 : 150), dir: 0 };
      cast.approaching.dir = cast.approaching.x < cast.bobberX ? 1 : -1;
    }
    if (cast.approaching) {
      const dx = cast.bobberX - cast.approaching.x;
      cast.approaching.x += Math.sign(dx) * Math.min(Math.abs(dx), 62 * dt);
    }
    if (cast.nibblesLeft > 0) {
      cast.nibbleTimer -= dt;
      if (cast.nibbleTimer <= 0) {
        cast.nibblesLeft -= 1;
        cast.nibbleTimer = 1.1 + state.rand() * 1.6;
        cast.bobberDip = 5; // the pale, shallow fake
        state.addRipple(cast.bobberX, 30);
        sfx.nibble();
        setMessage(cast, "A nibble… pale dip, no ring. Wait for the deep red plunge.", 2.2);
      }
    } else if (cast.waitTimer <= 0) {
      beginRealBite(state);
    }
  }

  if (cast.phase === "bite") {
    cast.biteWindow -= dt;
    cast.bobberDip = 13 + Math.sin(state.time * 26) * 3;
    if (cast.biteWindow <= 0) {
      cast.phase = "aim";
      cast.hooked = null;
      cast.approaching = null;
      setMessage(cast, "It spat the hook — a heartbeat too late. Cast again.", 3.5);
    }
  }
}

// The line from rod tip to wherever the business end is, with a sag that
// straightens as tension rises.
export function drawLine(ctx, state, endX, endY, tension = 0) {
  const tip = rodTip(state);
  const sag = (1 - tension) * Math.min(90, Math.abs(endX - tip.x) * 0.16);
  ctx.strokeStyle = tension > 0.82 ? "rgba(255,120,110,0.95)" : "rgba(238,244,255,0.9)";
  ctx.lineWidth = tension > 0.6 ? 3 : 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx.stroke();
}

export function drawBobberAndLure(ctx, state) {
  const cast = state.cast;
  if (cast.phase === "flying") {
    drawLine(ctx, state, cast.lure.x, cast.lure.y, 0.1);
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(cast.lure.x, cast.lure.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (cast.phase !== "waiting" && cast.phase !== "bite") return;

  const bobY = VIEW.waterY - 4 + Math.sin(state.time * 2.6) * 2.4 + cast.bobberDip;
  drawLine(ctx, state, cast.bobberX, bobY - 8, cast.phase === "bite" ? 0.75 : 0.08);

  // The approaching shadow under the surface.
  if (cast.approaching) {
    ctx.fillStyle = "rgba(16,26,48,0.5)";
    ctx.beginPath();
    ctx.ellipse(cast.approaching.x, VIEW.waterY + 34, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cast.approaching.x - cast.approaching.dir * 40, VIEW.waterY + 34);
    ctx.lineTo(cast.approaching.x - cast.approaching.dir * 62, VIEW.waterY + 22);
    ctx.lineTo(cast.approaching.x - cast.approaching.dir * 62, VIEW.waterY + 46);
    ctx.closePath();
    ctx.fill();
  }

  // Bobber: white top, red bottom; on a real bite it plunges and rings.
  if (cast.phase === "bite") {
    ctx.strokeStyle = "rgba(255,90,80,0.9)";
    ctx.lineWidth = 3;
    const ringR = 20 + Math.sin(state.time * 14) * 5;
    ctx.beginPath();
    ctx.ellipse(cast.bobberX, VIEW.waterY + 3, ringR, ringR * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ff5040";
    ctx.font = "bold 44px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("!", cast.bobberX, bobY - 34);
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cast.bobberX, bobY, 9, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#f4f6ff";
  ctx.fillRect(cast.bobberX - 9, bobY - 9, 18, 9);
  ctx.fillStyle = "#e83a30";
  ctx.fillRect(cast.bobberX - 9, bobY, 18, 9);
  ctx.restore();
  ctx.strokeStyle = "#26304f";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cast.bobberX, bobY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cast.bobberX, bobY - 9);
  ctx.lineTo(cast.bobberX, bobY - 17);
  ctx.stroke();
}
