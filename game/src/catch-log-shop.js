// catch-log-shop.js — what the day was worth: the catch counter, the log
// book, day earnings, and the tackle shop whose gear changes the cast,
// the tension band and the rare-fish odds.

import { VIEW } from "./lake-scene.js";
import { drawFish } from "./fish-species.js";
import { sfx } from "./sound-synth.js";

export const GEAR_TRACKS = [
  {
    id: "rod", name: "Rod", key: "1",
    levels: ["Dockside cane", "Split-bamboo rod", "Carbon lake rod", "Tournament caster"],
    costs: [18, 42, 85],
    effect: (lvl) => `cast +${lvl * 26}px further`,
  },
  {
    id: "line", name: "Line", key: "2",
    levels: ["Old mono", "Fresh mono", "Braided line", "Silk-core braid"],
    costs: [15, 38, 78],
    effect: (lvl) => `green band ${Math.round((0.72 + lvl * 0.07 - 0.16) * 100)}% wide`,
  },
  {
    id: "lure", name: "Lure", key: "3",
    levels: ["Bread crust", "Brass spinner", "Glow spoon", "Golden bell lure"],
    costs: [16, 40, 90],
    effect: (lvl) => lvl === 0 ? "rare fish are shy" : `rare fish odds ×${(1 + lvl * 0.9).toFixed(1)}`,
  },
];

export function makeLedger() {
  return {
    catches: [],       // { species, weightKg, value, phaseName, spotName }
    dayEarnings: 0,    // what today's fish sold for
    purse: 12,         // spendable cash (starts with a little float)
    best: null,
  };
}

export function recordCatch(state, caught, phaseName, spotName) {
  const ledger = state.ledger;
  const entry = { ...caught, phaseName, spotName };
  ledger.catches.push(entry);
  ledger.dayEarnings = Math.round((ledger.dayEarnings + caught.value) * 100) / 100;
  ledger.purse = Math.round((ledger.purse + caught.value) * 100) / 100;
  if (!ledger.best || caught.value > ledger.best.value) ledger.best = entry;
  return entry;
}

export function tryBuy(state, trackId) {
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  const level = state.gear[trackId];
  if (level >= 3) return "maxed";
  const cost = track.costs[level];
  if (state.ledger.purse < cost) {
    sfx.denied();
    return "broke";
  }
  state.ledger.purse = Math.round((state.ledger.purse - cost) * 100) / 100;
  state.gear[trackId] += 1;
  sfx.buy();
  sfx.coin();
  return "bought";
}

const money = (v) => `$${v.toFixed(2)}`;

// The right-hand rail: counter, earnings, log book, shop. Always on screen,
// so what the day is worth is never hidden behind a menu.
export function drawLedgerRail(ctx, state) {
  const x = VIEW.sceneRight;
  const w = VIEW.width - x;
  const grad = ctx.createLinearGradient(x, 0, VIEW.width, 0);
  grad.addColorStop(0, "#1c2747");
  grad.addColorStop(1, "#141d38");
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, w, VIEW.height);
  ctx.fillStyle = "#c98f3c";
  ctx.fillRect(x, 0, 3, VIEW.height);

  const pad = x + 20;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("Catch Log", pad, 40);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText(`Day ${state.day.number} at Duskline Lake`, pad, 62);

  // Counter + earnings, big enough to read at a glance.
  ctx.fillStyle = "rgba(255,217,138,0.1)";
  ctx.beginPath();
  ctx.roundRect(pad - 6, 76, w - 28, 86, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(`🎣 ${state.ledger.catches.length} caught`, pad + 4, 116);
  ctx.fillStyle = "#7fd4a8";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText(`Day earnings ${money(state.ledger.dayEarnings)}`, pad + 4, 150);

  if (state.ledger.best) {
    ctx.fillStyle = "#ffd98a";
    ctx.font = "italic 14.5px Georgia, serif";
    ctx.fillText(
      `Best today: ${state.ledger.best.species.name} ${state.ledger.best.weightKg.toFixed(2)} kg (${money(state.ledger.best.value)})`,
      pad, 182,
    );
  }

  // Log rows, newest first, with a little portrait of each species.
  let y = 196;
  const rows = [...state.ledger.catches].slice(-5).reverse();
  if (rows.length === 0) {
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "italic 16px Georgia, serif";
    ctx.fillText("No fish yet — the lake is waiting.", pad, y + 8);
    y += 30;
  }
  for (const entry of rows) {
    drawFish(ctx, entry.species, pad + 34, y + 12, 62, 1, 0);
    ctx.fillStyle = entry.species.trophy ? "#ffd23c" : "#eef2ff";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(entry.species.name, pad + 76, y + 8);
    ctx.fillStyle = "#9fb4d8";
    ctx.font = "14px Georgia, serif";
    ctx.fillText(`${entry.weightKg.toFixed(2)} kg · ${entry.spotName} · ${entry.phaseName}`, pad + 76, y + 27);
    ctx.fillStyle = "#7fd4a8";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText(money(entry.value), VIEW.width - 18, y + 8);
    ctx.textAlign = "left";
    y += 42;
  }

  // Shop.
  const shopY = 452;
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 23px Georgia, serif";
  ctx.fillText("Tackle Shop", pad, shopY);
  ctx.fillStyle = "#7fd4a8";
  ctx.font = "bold 18px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText(`purse ${money(state.ledger.purse)}`, VIEW.width - 18, shopY);
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fa3c8";
  ctx.font = "13.5px Georgia, serif";
  ctx.fillText("Buy between casts — keys 1 · 2 · 3 or click.", pad, shopY + 20);

  state.shopButtons = [];
  GEAR_TRACKS.forEach((track, i) => {
    const by = shopY + 34 + i * 68;
    const level = state.gear[track.id];
    const maxed = level >= 3;
    const cost = maxed ? null : track.costs[level];
    const afford = !maxed && state.ledger.purse >= cost;
    ctx.fillStyle = afford ? "rgba(63,174,98,0.2)" : "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.roundRect(pad - 6, by, w - 28, 60, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? "#3fae62" : "#3a4a72";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(`[${track.key}] ${track.name}: ${track.levels[level]}`, pad + 4, by + 23);
    ctx.fillStyle = "#9fb4d8";
    ctx.font = "13.5px Georgia, serif";
    ctx.fillText(track.effect(level), pad + 4, by + 43);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? "#ffd98a" : "#3a4a72";
      ctx.beginPath();
      ctx.arc(pad + 150 + p * 16, by + 39, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "right";
    ctx.fillStyle = maxed ? "#ffd98a" : afford ? "#7fd4a8" : "#e88a7a";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(maxed ? "MAX" : money(cost), VIEW.width - 26, by + 23);
    ctx.textAlign = "left";
    state.shopButtons.push({ trackId: track.id, x: pad - 6, y: by, w: w - 28, h: 60 });
  });
}
