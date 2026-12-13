// lake-scene.js — the dusk lake itself: layered sky, ridges, pines, animated
// water with a sun path, reed beds, the dock, and the angler. All procedural.

export const VIEW = {
  width: 1280,
  height: 720,
  sceneRight: 952, // the log/shop rail starts here
  waterY: 438,     // surface line
  dockY: 452,      // top of the dock planks
  anglerX: 168,
};

export function rodTip(state) {
  // The rod bends with charge and with fight tension.
  const bend = state.rodBend || 0;
  return { x: 262 - bend * 46, y: 318 + bend * 52 };
}

function ridge(ctx, baseY, amp, colour, seed, width) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= width; x += 24) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.006 + seed) * Math.cos(x * 0.0021 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, baseY);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s;
    const top = y - (16 + i * 15) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 18 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 18 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, palette, time, dayProgressValue) {
  const { sceneRight, waterY } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, waterY);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.72, palette.skyLow);
  grad.addColorStop(1, palette.sun);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sceneRight, waterY + 2);

  // Sun (or low moon at nightfall) travelling its arc.
  const sunX = 120 + dayProgressValue * 700;
  const sunY = 330 - Math.sin(Math.min(1, dayProgressValue * 1.06) * Math.PI) * 235;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, palette.sun);
  halo.addColorStop(0.25, "rgba(255,190,110,0.35)");
  halo.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // Drifting cloud bands catching the light.
  ctx.fillStyle = "rgba(255,225,200,0.16)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 230 + time * (4 + i)) % (sceneRight + 260)) - 130;
    const cy = 52 + i * 34;
    const w = 120 + (i % 3) * 55;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 11 + (i % 2) * 5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.4, cy + 7, w * 0.62, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds heading home, more of them as the light goes.
  ctx.strokeStyle = "rgba(28,32,58,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((time * 22 + i * 190) % (sceneRight + 120)) - 60;
    const by = 92 + i * 26 + Math.sin(time * 2 + i) * 5;
    const flap = Math.sin(time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, palette, time, dayProgressValue) {
  const { sceneRight, waterY, height } = VIEW;
  const grad = ctx.createLinearGradient(0, waterY, 0, height);
  grad.addColorStop(0, palette.water);
  grad.addColorStop(0.35, "#1d3157");
  grad.addColorStop(1, "#101d3a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, sceneRight, height - waterY);

  // Sun path: broken glitter under the sun's x position.
  const sunX = 120 + dayProgressValue * 700;
  for (let i = 0; i < 46; i++) {
    const depth = i / 46;
    const y = waterY + 8 + depth * (height - waterY - 26);
    const spread = 26 + depth * 150;
    const wob = Math.sin(time * 2.4 + i * 1.9) * spread * 0.32;
    const len = 14 + depth * 64 * (0.6 + 0.4 * Math.sin(time * 3 + i * 2.7));
    ctx.fillStyle = `rgba(255,190,110,${0.22 * palette.glow * (1 - depth * 0.55)})`;
    ctx.fillRect(sunX + wob - len / 2, y, len, 2.6);
  }

  // Slow surface ripples everywhere else.
  ctx.strokeStyle = "rgba(190,220,255,0.16)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = waterY + 14 + ((i * 37) % 240);
    const x = ((i * 173 + time * (9 + (i % 5) * 3)) % (sceneRight + 120)) - 60;
    const len = 26 + (i % 4) * 16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }

  // Bright surface line where sky meets water.
  ctx.fillStyle = "rgba(255,220,180,0.5)";
  ctx.fillRect(0, waterY - 1, sceneRight, 2);
}

function drawReeds(ctx, time) {
  const { waterY } = VIEW;
  // The reed bed on the left shallows, plus a fringe at the far shore.
  const beds = [
    { from: 300, to: 452, tall: 1 },
    { from: 856, to: VIEW.sceneRight, tall: 0.8 },
  ];
  for (const bed of beds) {
    for (let x = bed.from; x < bed.to; x += 9) {
      const sway = Math.sin(time * 1.3 + x * 0.11) * 4;
      const hgt = (46 + ((x * 37) % 44)) * bed.tall;
      ctx.strokeStyle = x % 27 < 9 ? "#3d5c3a" : "#527a48";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, waterY + 16);
      ctx.quadraticCurveTo(x + sway * 0.4, waterY - hgt * 0.6, x + sway, waterY - hgt);
      ctx.stroke();
      if (x % 36 < 9) { // cattail head
        ctx.fillStyle = "#6b4a2c";
        ctx.beginPath();
        ctx.ellipse(x + sway, waterY - hgt + 8, 3.4, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawDockAndAngler(ctx, state, time) {
  const { dockY, anglerX, waterY } = VIEW;
  // Posts going into the water.
  ctx.fillStyle = "#4a3626";
  for (const px of [36, 128, 224, 300]) ctx.fillRect(px, dockY, 13, waterY - dockY + 66);
  // Planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? "#7a5a3c" : "#86664a";
    ctx.fillRect(8 + i * 37, dockY - 8, 34, 12);
  }
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(8, dockY + 4, 332, 5);
  // Bucket and tackle box beside the angler.
  ctx.fillStyle = "#3c6e8a";
  ctx.beginPath();
  ctx.moveTo(96, dockY - 8);
  ctx.lineTo(102, dockY - 34);
  ctx.lineTo(128, dockY - 34);
  ctx.lineTo(134, dockY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b8543c";
  ctx.fillRect(238, dockY - 26, 46, 18);
  ctx.fillStyle = "#8f3e2c";
  ctx.fillRect(238, dockY - 30, 46, 6);

  // Angler: seated silhouette with hat, breathing gently, arm to the rod.
  const bob = Math.sin(time * 1.6) * 1.6;
  const hipY = dockY - 34 + bob;
  ctx.strokeStyle = "#232c4a";
  ctx.lineCap = "round";
  ctx.lineWidth = 13;
  ctx.beginPath(); // legs along the dock edge
  ctx.moveTo(anglerX - 6, hipY + 26);
  ctx.lineTo(anglerX + 34, dockY - 12);
  ctx.lineTo(anglerX + 40, dockY + 22);
  ctx.stroke();
  ctx.lineWidth = 17;
  ctx.beginPath(); // torso leaning into the cast
  ctx.moveTo(anglerX - 4, hipY + 24);
  ctx.lineTo(anglerX + 10, hipY - 34);
  ctx.stroke();
  // Head + wide hat.
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath();
  ctx.arc(anglerX + 14, hipY - 50, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c98f3c";
  ctx.beginPath();
  ctx.ellipse(anglerX + 14, hipY - 58, 26, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(anglerX + 14, hipY - 62, 14, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip.
  const grip = { x: anglerX + 44, y: hipY - 16 };
  ctx.strokeStyle = "#2e3a5e";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(anglerX + 8, hipY - 26);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath();
  ctx.arc(grip.x, grip.y, 6, 0, Math.PI * 2);
  ctx.fill();

  // The rod itself: a tapered curve that bends under load.
  const tip = rodTip(state);
  const bend = state.rodBend || 0;
  ctx.strokeStyle = "#8a6844";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 8);
  ctx.quadraticCurveTo(
    grip.x + 58 - bend * 30, grip.y - 66 + bend * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = "rgba(230,235,255,0.85)";
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i++) {
    const t = i / 3.4;
    const gx = grip.x + (tip.x - grip.x) * t;
    const gy = grip.y + (tip.y - grip.y) * t - Math.sin(t * Math.PI) * 14 + bend * t * 20;
    ctx.beginPath();
    ctx.arc(gx, gy + 4, 3.4 - t, 0, Math.PI * 2);
    ctx.stroke();
  }
  return { grip, tip };
}

// Expanding rings where something touched the surface.
export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    const t = r.age / r.life;
    if (t >= 1) continue;
    ctx.strokeStyle = `rgba(220,240,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, VIEW.waterY + 3, 6 + t * r.size, (6 + t * r.size) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Droplets thrown up by splashes and jumping fish.
export function drawSplashes(ctx, drops) {
  ctx.fillStyle = "rgba(225,244,255,0.9)";
  for (const d of drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Fireflies over the reeds once the light goes, and a lit lantern on the
// dock post — the lake's evening signature.
function drawEveningDetails(ctx, state, time) {
  const phase = state.day.phaseIndex;
  if (phase >= 2) {
    for (let i = 0; i < 22; i++) {
      const fx = 290 + ((i * 67) % 640) + Math.sin(time * 0.9 + i * 2.3) * 16;
      const fy = VIEW.waterY - 26 - ((i * 41) % 90) + Math.cos(time * 1.2 + i) * 9;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + i * 1.4));
      ctx.fillStyle = `rgba(255,232,150,${0.75 * pulse})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const lanternX = 312, lanternY = VIEW.dockY - 64;
  ctx.strokeStyle = "#4a3626";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lanternX, VIEW.dockY - 6);
  ctx.lineTo(lanternX, lanternY - 12);
  ctx.stroke();
  const glow = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 58);
  glow.addColorStop(0, "rgba(255,205,120,0.85)");
  glow.addColorStop(1, "rgba(255,205,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lanternX - 60, lanternY - 60, 120, 120);
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(lanternX - 8, lanternY - 13, 16, 5);
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(lanternX - 6, lanternY - 8, 12, 15);
  ctx.fillStyle = "#2c3a5e";
  ctx.fillRect(lanternX - 8, lanternY + 7, 16, 4);
}

export function drawScene(ctx, state, palette, time) {
  const progress = state.day.elapsed / 180;
  drawSky(ctx, palette, time, progress);
  ridge(ctx, VIEW.waterY, 150, "rgba(64,72,120,0.75)", 1.7, VIEW.sceneRight);
  ridge(ctx, VIEW.waterY, 96, "rgba(44,54,92,0.92)", 4.2, VIEW.sceneRight);
  // Pine shore on the right.
  for (let i = 0; i < 14; i++) {
    pine(ctx, 700 + i * 19, VIEW.waterY + 2, 0.8 + (i % 4) * 0.22, "#22304f");
  }
  for (let i = 0; i < 7; i++) {
    pine(ctx, 24 + i * 22, VIEW.waterY + 2, 0.7 + (i % 3) * 0.2, "#26355a");
  }
  drawWater(ctx, palette, time, progress);
  drawReeds(ctx, time);
  const rig = drawDockAndAngler(ctx, state, time);
  drawEveningDetails(ctx, state, time);
  return rig;
}
