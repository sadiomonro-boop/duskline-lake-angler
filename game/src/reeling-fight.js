// reeling-fight.js — the fight: hold to reel the fish in, release while it
// runs, and keep line tension inside the green band or the line snaps /
// the hook slips. The fish tires; a tired fish comes to the dock.

import { VIEW } from "./lake-scene.js";
import { drawFish } from "./fish-species.js";
import { drawLine, setMessage } from "./cast-and-bite.js";
import { sfx } from "./sound-synth.js";

export function makeFight() {
  return {
    distance: 1,      // 1 = at the bobber, 0 = at the dock
    tension: 0.35,    // 0 slack … 1 snapping
    stamina: 1,       // the fish's remaining strength
    runTimer: 0,      // >0 while the fish is making a run
    runCooldown: 1.2,
    fishX: 0,
    fishY: 0,
    jump: 0,          // 0..1 through a leap out of the water
    jumpTimer: 2.2,
    clickTimer: 0,
    dangerTime: 0,    // time spent in the red
    slackTime: 0,     // time spent with a slack line
  };
}

export function beginFight(state) {
  const fight = makeFight();
  fight.fishX = state.cast.bobberX;
  fight.fishY = VIEW.waterY + 40;
  state.fight = fight;
}

// Safe band widens with better line; returns [low, high].
export function safeBand(gear) {
  return [0.16, 0.72 + gear.line * 0.07];
}

// Returns "landed" | "snapped" | "slipped" | null.
export function tickFight(state, dt, reeling) {
  const fight = state.fight;
  const hooked = state.cast.hooked;
  if (!fight || !hooked) return null;
  const strength = hooked.species.fight * (0.55 + Math.min(1, hooked.weightKg / 4) * 0.65);
  const [, bandHigh] = safeBand(state.gear);

  // The fish decides to run, more often while it is fresh.
  fight.runCooldown -= dt;
  if (fight.runTimer > 0) {
    fight.runTimer -= dt;
  } else if (fight.runCooldown <= 0 && fight.stamina > 0.18) {
    fight.runTimer = 0.7 + state.rand() * 0.9;
    fight.runCooldown = 1.1 + state.rand() * 1.6 + (1 - fight.stamina) * 1.4;
    if (state.rand() < 0.55) { // it breaks the surface on the run
      fight.jump = 0.0001;
      sfx.splash(true);
      state.addSplash(fight.fishX, 14, 190);
    }
  }
  const running = fight.runTimer > 0;

  // Tension: reeling and runs pull it up, releasing lets it fall.
  let delta = -0.55;                                   // natural give
  if (reeling) delta += 0.95;
  if (running) delta += strength * 1.15;
  if (reeling && running) delta += strength * 0.55;    // reeling into a run is how lines snap
  fight.tension = Math.max(0, Math.min(1.05, fight.tension + delta * dt));

  // Distance: reeling gains line unless the fish is running hard.
  if (reeling && !running) fight.distance -= dt * (0.16 + (1 - fight.stamina) * 0.14);
  if (reeling && running) fight.distance -= dt * 0.03;
  if (!reeling && running) fight.distance += dt * 0.1 * strength;
  fight.distance = Math.max(0, Math.min(1.12, fight.distance));

  // Working against tension tires the fish.
  if (fight.tension > 0.3) fight.stamina -= dt * (0.05 + fight.tension * 0.11) * (1.25 - strength * 0.5);
  fight.stamina = Math.max(0, fight.stamina);
  if (fight.stamina <= 0.02) fight.distance -= dt * 0.3; // spent: it slides in

  // Danger bookkeeping.
  if (fight.tension > bandHigh) {
    fight.dangerTime += dt;
    if (fight.tension >= 1 || fight.dangerTime > 1.15) return "snapped";
  } else {
    fight.dangerTime = Math.max(0, fight.dangerTime - dt * 2);
  }
  if (fight.tension < 0.07 && !running) {
    fight.slackTime += dt;
    if (fight.slackTime > 1.6) return "slipped";
  } else {
    fight.slackTime = 0;
  }

  // Position: between the dock and the cast point, thrashing as it nears.
  const nearX = 356;
  const farX = state.cast.bobberX;
  fight.fishX = nearX + (farX - nearX) * fight.distance + Math.sin(state.time * 3.1) * 9;
  if (fight.jump > 0) {
    fight.jump += dt * 1.5;
    if (fight.jump >= 1) {
      fight.jump = 0;
      sfx.splash(true);
      state.addSplash(fight.fishX, 15, 180);
      state.addRipple(fight.fishX, 66);
    }
  }
  const leap = fight.jump > 0 ? Math.sin(fight.jump * Math.PI) * 118 : 0;
  const surfacePull = fight.tension * 26;
  fight.fishY = VIEW.waterY + 44 - surfacePull - leap + Math.sin(state.time * 5.2) * 5;

  if (reeling) {
    fight.clickTimer -= dt;
    if (fight.clickTimer <= 0) {
      fight.clickTimer = 0.09;
      sfx.reelClick();
    }
  }
  state.rodBend = 0.2 + fight.tension * 0.75;

  if (fight.distance <= 0.02) return "landed";
  return null;
}

export function endFight(state, outcome) {
  const cast = state.cast;
  const hooked = cast.hooked;
  state.rodBend = 0;
  if (outcome === "snapped") {
    sfx.lineSnap();
    setMessage(cast, `SNAP! The line parted — ${hooked.species.name} keeps the lure. Release during its runs!`, 4);
  } else if (outcome === "slipped") {
    sfx.splash(false);
    setMessage(cast, `Slack line… the ${hooked.species.name} shook the hook free. Keep some tension on.`, 4);
  }
  cast.hooked = null;
  cast.approaching = null;
  state.fight = null;
  cast.phase = "aim";
}

export function drawFight(ctx, state) {
  const fight = state.fight;
  const hooked = state.cast.hooked;
  if (!fight || !hooked) return;
  const len = 92 + Math.min(130, hooked.weightKg * 30);
  const dir = fight.jump > 0 ? -1 : (Math.sin(state.time * 1.7) > 0 ? -1 : 1);

  // Shadow first, so the fish reads as being in the water, not on it.
  ctx.fillStyle = "rgba(10,18,36,0.22)";
  ctx.beginPath();
  ctx.ellipse(fight.fishX, VIEW.waterY + 52, len * 0.44, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const tilt = fight.jump > 0 ? Math.cos(fight.jump * Math.PI) * -0.7 : Math.sin(state.time * 6) * 0.14;
  // The line ends exactly at the mouth: the nose point of the fish body,
  // carried through the same facing flip and leap rotation the fish is
  // drawn with, so line and mouth meet at every angle.
  const noseLocalX = dir * len * 0.49;
  const noseLocalY = -2;
  const rot = tilt * dir;
  const mouthX = fight.fishX + noseLocalX * Math.cos(rot) - noseLocalY * Math.sin(rot);
  const mouthY = fight.fishY + noseLocalX * Math.sin(rot) + noseLocalY * Math.cos(rot);
  drawLine(ctx, state, mouthX, mouthY, fight.tension);
  ctx.save();
  ctx.translate(fight.fishX, fight.fishY);
  ctx.rotate(tilt * dir);
  ctx.translate(-fight.fishX, -fight.fishY);
  drawFish(ctx, hooked.species, fight.fishX, fight.fishY, len, dir, state.time * 9);
  ctx.restore();

  if (fight.jump > 0.05 && fight.jump < 0.95) {
    ctx.fillStyle = "rgba(255,240,200,0.95)";
    ctx.font = "bold 21px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(hooked.species.name + "!", fight.fishX, fight.fishY - len * 0.42);
  }
}

// The tension meter: a vertical gauge beside the scene with the safe band
// painted green, the snap zone red, and a needle you feather.
export function drawTensionMeter(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const [low, high] = safeBand(state.gear);
  const x = 856, y = 150, w = 34, h = 330;
  ctx.fillStyle = "rgba(14,20,40,0.82)";
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 52, w + 24, h + 96, 12);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("LINE", x + w / 2, y - 30);
  ctx.fillText("TENSION", x + w / 2, y - 10);

  const zone = (from, to, colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y + h * (1 - to), w, h * (to - from));
  };
  zone(0, low, "#5a6b8a");        // slack: hook can slip
  zone(low, high, "#3fae62");     // the green you live in
  zone(high, 0.92, "#e8a33c");    // straining
  zone(0.92, 1, "#e83a30");       // snap
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  const needleY = y + h * (1 - Math.min(1, fight.tension));
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x - 8, needleY);
  ctx.lineTo(x + w + 8, needleY - 7);
  ctx.lineTo(x + w + 8, needleY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 4, needleY - 2, w + 8, 4);

  ctx.fillStyle = fight.tension > high ? "#ff7a6e" : "#cfe3ff";
  ctx.font = "bold 15px Georgia, serif";
  const label = fight.tension > high ? "EASE OFF!" : fight.tension < low ? "TOO SLACK" : "IN THE GREEN";
  ctx.fillText(label, x + w / 2, y + h + 26);

  // Fish stamina under the gauge.
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "13px Georgia, serif";
  ctx.fillText("fish stamina", x + w / 2, y + h + 46);
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(x - 6, y + h + 52, w + 12, 8);
  ctx.fillStyle = "#7fd4a8";
  ctx.fillRect(x - 6, y + h + 52, (w + 12) * fight.stamina, 8);

  // How much line is left to win back, as a dock-ward progress bar.
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "13px Georgia, serif";
  ctx.fillText("to the dock", x + w / 2, y + h + 78);
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(x - 6, y + h + 84, w + 12, 8);
  ctx.fillStyle = "#ffb35c";
  ctx.fillRect(x - 6, y + h + 84, (w + 12) * (1 - Math.min(1, fight.distance)), 8);
}
