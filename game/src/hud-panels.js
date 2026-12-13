// hud-panels.js — everything the player reads over the water: title bar,
// day clock, spot picker, power meter, message ribbon, catch card,
// help overlay, pause veil and the end-of-day summary.

import { VIEW } from "./lake-scene.js";
import { SPOTS, drawFish } from "./fish-species.js";
import { dayClockLabel, dayProgress, phaseOf, PHASE_HINTS } from "./day-cycle.js";
import { castLandingX, spotOf } from "./cast-and-bite.js";

const money = (v) => `$${v.toFixed(2)}`;

export function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(13,19,38,0.72)";
  ctx.beginPath();
  ctx.roundRect(14, 12, 560, 64, 12);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("Duskline Lake Angler", 30, 42);
  ctx.fillStyle = "#cfe3ff";
  ctx.font = "16px Georgia, serif";
  ctx.fillText(
    `Day ${state.day.number} · ${phaseOf(state.day).name} · ${dayClockLabel(state.day)}`,
    30, 66,
  );
  // Day progress as a sun track.
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(360, 52, 196, 8);
  ctx.fillStyle = "#ffb35c";
  ctx.fillRect(360, 52, 196 * dayProgress(state.day), 8);
  ctx.beginPath();
  ctx.arc(360 + 196 * dayProgress(state.day), 56, 7, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSpotPicker(ctx, state) {
  const cast = state.cast;
  const y = 88;
  ctx.textAlign = "left";
  SPOTS.forEach((spot, i) => {
    const x = 14 + i * 196;
    const active = cast.spotIndex === i;
    ctx.fillStyle = active ? "rgba(255,217,138,0.92)" : "rgba(13,19,38,0.66)";
    ctx.beginPath();
    ctx.roundRect(x, y, 186, 52, 10);
    ctx.fill();
    ctx.fillStyle = active ? "#26304f" : "#eef2ff";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(`${i === 0 ? "◀" : i === 2 ? "▶" : "●"} ${spot.name}`, x + 12, y + 22);
    ctx.fillStyle = active ? "#5a4a2c" : "#9fb4d8";
    ctx.font = "12.5px Georgia, serif";
    ctx.fillText(spot.hint, x + 12, y + 41);
  });
  ctx.fillStyle = "rgba(238,244,255,0.85)";
  ctx.font = "14px Georgia, serif";
  ctx.fillText("A / D or ← / → choose where to cast", 16, y + 72);
  ctx.fillStyle = "rgba(255,217,138,0.92)";
  ctx.font = "italic 15px Georgia, serif";
  ctx.fillText(PHASE_HINTS[phaseOf(state.day).id], 16, y + 94);
}

export function drawPowerMeter(ctx, state) {
  const cast = state.cast;
  if (cast.phase !== "aim" && cast.phase !== "charging") return;
  const x = 120, y = 560, w = 430, h = 26;
  ctx.fillStyle = "rgba(13,19,38,0.78)";
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 40, w + 28, h + 58, 12);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "left";
  const spot = spotOf(cast);
  ctx.fillText(
    cast.phase === "charging"
      ? `Casting to ${spot.name}… release to let it fly!`
      : `Hold SPACE (or mouse) to charge a cast to ${spot.name}`,
    x, y - 14,
  );
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#3fae62");
  grad.addColorStop(0.65, "#e8c33c");
  grad.addColorStop(1, "#e8543c");
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * cast.power, h);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Sweet-spot marker for this spot.
  const sweet = x + w * 0.55;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(sweet, y - 6);
  ctx.lineTo(sweet - 6, y - 14);
  ctx.lineTo(sweet + 6, y - 14);
  ctx.closePath();
  ctx.fill();
  // Landing preview ring on the water while charging.
  if (cast.phase === "charging") {
    const lx = Math.min(VIEW.sceneRight - 40, Math.max(330, castLandingX(cast, state.gear)));
    ctx.strokeStyle = "rgba(255,217,138,0.9)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(lx, VIEW.waterY + 4, 30, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd98a";
    ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(spot.name, lx, VIEW.waterY - 16);
    ctx.textAlign = "left";
  }
}

export function drawMessageRibbon(ctx, state) {
  const cast = state.cast;
  if (!cast.message || cast.messageTimer <= 0) return;
  ctx.font = "bold 20px Georgia, serif";
  const w = Math.min(880, ctx.measureText(cast.message).width + 44);
  const x = (VIEW.sceneRight - w) / 2;
  const y = 656;
  ctx.fillStyle = cast.phase === "bite" ? "rgba(150,30,24,0.92)" : "rgba(13,19,38,0.85)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 42, 12);
  ctx.fill();
  ctx.strokeStyle = cast.phase === "bite" ? "#ff8a7a" : "#c98f3c";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(cast.message, VIEW.sceneRight / 2, y + 28);
  ctx.textAlign = "left";
}

export function drawCatchCard(ctx, state) {
  const card = state.catchCard;
  if (!card) return;
  const { caught } = card;
  const w = 470, h = 252;
  const x = (VIEW.sceneRight - w) / 2;
  const y = 168 + Math.sin(Math.min(1, card.age * 3) * Math.PI * 0.5) * -8;
  ctx.fillStyle = "rgba(16,24,48,0.94)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = caught.species.trophy ? "#ffd23c" : "#c98f3c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = caught.species.trophy ? "#ffd23c" : "#ffd98a";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText(caught.species.trophy ? "★ TROPHY CATCH ★" : "Caught!", x + w / 2, y + 38);
  drawFish(ctx, caught.species, x + w / 2, y + 104, 230, 1, state.time * 6);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 31px Georgia, serif";
  ctx.fillText(caught.species.name, x + w / 2, y + 168);
  ctx.fillStyle = "#cfe3ff";
  ctx.font = "19px Georgia, serif";
  ctx.fillText(`${caught.weightKg.toFixed(2)} kg — sold for ${money(caught.value)}`, x + w / 2, y + 196);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "italic 15.5px Georgia, serif";
  ctx.fillText(caught.species.note, x + w / 2, y + 220);
  ctx.fillStyle = "#7fd4a8";
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText("Press SPACE / click to cast again", x + w / 2, y + 242);
  ctx.textAlign = "left";
}

export function drawHelpOverlay(ctx, state) {
  if (!state.showHelp) return;
  ctx.fillStyle = "rgba(10,15,32,0.88)";
  ctx.fillRect(0, 0, VIEW.sceneRight, VIEW.height);
  const lines = [
    ["How to fish Duskline Lake", 30, "#ffd98a"],
    ["1 · Choose a spot — A/D or ←/→: Reed Beds, Open Shallows, Deep Drop-off.", 19, "#eef2ff"],
    ["    Different spots and times of day bring different species.", 17, "#9fb4d8"],
    ["2 · Hold SPACE or mouse to charge the cast, release to let it fly.", 19, "#eef2ff"],
    ["3 · Read the bobber. A pale shallow dip is a nibble — ignore it!", 19, "#eef2ff"],
    ["    The real bite plunges deep red with a ring and a shout: hook instantly.", 17, "#ffb0a0"],
    ["4 · Fight: hold to reel, release while the fish runs. Keep the needle", 19, "#eef2ff"],
    ["    in the GREEN. Red snaps the line; slack lets the hook slip.", 17, "#9fb4d8"],
    ["5 · Spend earnings in the Tackle Shop (keys 1/2/3): rod casts further,", 19, "#eef2ff"],
    ["    line widens the green band, lure draws rare fish like the Golden Bellfish.", 17, "#9fb4d8"],
    ["P pause · M mute · H help. The day ends at nightfall — make it count!", 17, "#ffd98a"],
  ];
  ctx.textAlign = "left";
  let y = 150;
  for (const [text, size, colour] of lines) {
    ctx.fillStyle = colour;
    ctx.font = `${size >= 24 ? "bold " : ""}${size}px Georgia, serif`;
    ctx.fillText(text, 70, y);
    y += size + 17;
  }
}

export function drawDaySummary(ctx, state) {
  if (state.cast.phase !== "summary") return;
  ctx.fillStyle = "rgba(10,15,32,0.82)";
  ctx.fillRect(0, 0, VIEW.sceneRight, VIEW.height);
  const w = 560, h = 400;
  const x = (VIEW.sceneRight - w) / 2, y = 130;
  ctx.fillStyle = "rgba(20,29,56,0.97)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = "#c98f3c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 32px Georgia, serif";
  ctx.fillText(`Day ${state.day.number} — what it was worth`, x + w / 2, y + 52);
  const ledger = state.ledger;
  const totalWeight = ledger.catches.reduce((sum, c) => sum + c.weightKg, 0);
  ctx.fillStyle = "#eef2ff";
  ctx.font = "21px Georgia, serif";
  ctx.fillText(`${ledger.catches.length} fish caught · ${totalWeight.toFixed(2)} kg of lake`, x + w / 2, y + 98);
  ctx.fillStyle = "#7fd4a8";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText(`Day earnings ${money(ledger.dayEarnings)}`, x + w / 2, y + 152);
  if (ledger.best) {
    drawFish(ctx, ledger.best.species, x + w / 2, y + 212, 190, 1, state.time * 5);
    ctx.fillStyle = "#cfe3ff";
    ctx.font = "19px Georgia, serif";
    ctx.fillText(
      `Best of the day: ${ledger.best.species.name}, ${ledger.best.weightKg.toFixed(2)} kg (${money(ledger.best.value)})`,
      x + w / 2, y + 272,
    );
  } else {
    ctx.fillStyle = "#9fb4d8";
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillText("An empty creel today. The lake keeps its secrets… this time.", x + w / 2, y + 230);
  }
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("Press ENTER for the next dawn (gear and purse carry over)", x + w / 2, y + 336);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("Species shift with spot and hour — dawn reeds, golden shallows, night depths.", x + w / 2, y + 366);
  ctx.textAlign = "left";
}

export function drawPauseVeil(ctx, state) {
  if (!state.paused || state.staged) return;
  ctx.fillStyle = "rgba(10,15,32,0.6)";
  ctx.fillRect(0, 0, VIEW.sceneRight, VIEW.height);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 44px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Paused — press P to fish on", VIEW.sceneRight / 2, 360);
  ctx.textAlign = "left";
}

export function drawControlsHint(ctx, state) {
  ctx.fillStyle = "rgba(238,244,255,0.75)";
  ctx.font = "14.5px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("SPACE/click: cast · hook · reel (hold)    H help · P pause · M mute", 16, 706);
}
