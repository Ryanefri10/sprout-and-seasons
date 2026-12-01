// Sprout & Seasons — all drawing. One fixed 1280x720 logical canvas, scaled by CSS.
// Every frame is a pure function of the world state plus the screen, so a staged
// world always paints the same picture.
import {
  CAN_MAX, CROPS, DAY_SECONDS, DAYS_PER_SEASON, FIELD, FONT, GOAL_COINS,
  GRID, PALETTE, POND, SEASONS,
} from './config.js';
import { plotCenter, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function seasonOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

function stageOf(growth) {
  if (growth >= 1) return 3;
  if (growth >= 0.55) return 2;
  if (growth >= 0.22) return 1;
  return 0;
}

function drawCrop(ctx, type, growth, cx, cy, withered) {
  const crop = CROPS[type];
  const stage = stageOf(growth);
  const s = 1 + stage * 0.22;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (withered) {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -14, -16, -8);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -16, 14, -10);
    ctx.stroke();
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath(); ctx.ellipse(-16, -8, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -10, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(stage >= 2 ? 4 : 0, -14, 0, -22 - stage * 4);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 10, -8 - stage * 3, 10, 5, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 0) { ctx.restore(); return; }
  if (stage === 1) {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.arc(0, -26, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Buds, then bloom and fruit.
  ctx.fillStyle = crop.bloom;
  for (const [dx, dy] of [[-9, -24], [9, -24], [0, -30]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-12, -12, 7], [12, -14, 7], [0, -8, 8]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(dx - 2, dy - 2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
    // Mature glow so ready crops read at a glance.
    ctx.strokeStyle = 'rgba(255,217,77,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(0, -14, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawGardener(ctx, player, watering) {
  const { x, y, facing } = player;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 16, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-9, 2, 7, 14);
  ctx.fillRect(2, 2, 7, 14);
  // Body: green overalls.
  ctx.fillStyle = '#4d8f3a';
  rr(ctx, -13, -16, 26, 20, 6); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-13, -8, 26, 3);
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -24, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -30, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8, -38, 16, 8);
  // Arm + the watering can, held out on the facing side.
  const armX = facing * 13;
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(facing * 8, -10); ctx.lineTo(armX + facing * 8, -2); ctx.stroke();
  const canX = armX + facing * 12;
  const tilt = watering > 0 ? 0.7 : 0.15;
  ctx.save();
  ctx.translate(canX, 0);
  ctx.rotate(facing * tilt);
  ctx.fillStyle = '#5b8fb9';
  rr(ctx, -11, -12, 22, 16, 4); ctx.fill();
  ctx.fillStyle = '#4a7ba6';
  ctx.beginPath(); ctx.moveTo(11, -8); ctx.lineTo(24, -16); ctx.lineTo(24, -10); ctx.lineTo(11, -2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a6a94';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-11, -6, 7, Math.PI * 0.6, Math.PI * 1.6); ctx.stroke();
  ctx.restore();
  if (watering > 0) {
    ctx.strokeStyle = 'rgba(77,178,255,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const dx = canX + facing * (26 + i * 3);
      ctx.beginPath(); ctx.moveTo(dx, 12); ctx.lineTo(dx - facing * 2, 26 + (i % 2) * 6); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCalendar(ctx, state) {
  const season = SEASONS[seasonOfDay(state.day)];
  const cellW = 24;
  const cellH = 30;
  const x0 = 300;
  const y0 = 14;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const gx = x0 + s * (7 * cellW + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, gx - 4, y0 + 16, 7 * cellW + 8, cellH + 8, 6); ctx.fill();
    text(ctx, SEASONS[s].short, gx + (7 * cellW) / 2, y0 + 14, 10, s === seasonOfDay(state.day) ? PALETTE.gold : PALETTE.muted, 'center', '800');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = gx + d * cellW;
      const cy = y0 + 18;
      ctx.fillStyle = day < state.day ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      rr(ctx, cx + 1, cy, cellW - 2, cellH, 4); ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.5;
        rr(ctx, cx + 1, cy, cellW - 2, cellH, 4); ctx.stroke();
      }
      text(ctx, String(day), cx + cellW / 2, cy + 20, 12, day === state.day ? '#fff' : PALETTE.text, 'center', day === state.day ? '800' : '600');
      if (state.rainDays.has(day)) {
        ctx.fillStyle = '#4db2ff';
        ctx.beginPath(); ctx.arc(cx + cellW - 6, cy + 6, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      if (day < state.day) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx + 7, cy + 15); ctx.lineTo(cx + 11, cy + 20); ctx.lineTo(cx + 18, cy + 10); ctx.stroke();
      }
    }
  }
  // Day progress bar under the calendar.
  const barX = x0;
  const barY = y0 + 56;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, barX, barY, 7 * cellW * 4 + 30, 6, 3); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, barX, barY, (7 * cellW * 4 + 30) * (state.dayTime / DAY_SECONDS), 6, 3); ctx.fill();
  text(ctx, `DAY ${state.day} / 28 — ${season.name.toUpperCase()}${state.rainDays.has(state.day) ? ' · RAINY DAY' : ''}`, barX, barY + 22, 11, PALETTE.muted, 'left', '700');
}

function drawPanel(ctx, state, muted) {
  // Left panel: seed inventory, harvest inventory, watering-can meter.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 12, 104, 300, 604, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 12, 104, 300, 604, 12); ctx.stroke();

  text(ctx, 'SEED POUCH  (1–4 to pick, B to buy ×3)', 28, 132, 12, PALETTE.muted, 'left', '800');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const y = 152 + i * 62;
    const selected = state.player.tool === i;
    ctx.fillStyle = selected ? 'rgba(255,217,77,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, 24, y, 276, 54, 8); ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      rr(ctx, 24, y, 276, 54, 8); ctx.stroke();
    }
    drawCrop(ctx, i, 1, 50, y + 36, false);
    text(ctx, `${i + 1} · ${crop.name}`, 88, y + 24, 15, PALETTE.text, 'left', '800');
    const loved = crop.seasons.includes(seasonOfDay(state.day));
    text(ctx, loved ? '★ in season · grows fast, +50% sell' : 'out of season · grows slow', 88, y + 42, 11, loved ? PALETTE.gold : PALETTE.muted, 'left', '600');
    text(ctx, `×${state.seeds[i]}`, 288, y + 24, 16, PALETTE.text, 'right', '800');
    text(ctx, `${crop.seedCost}c`, 288, y + 42, 11, PALETTE.muted, 'right', '600');
  }

  text(ctx, 'HARVEST BASKET', 28, 414, 12, PALETTE.muted, 'left', '800');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const y = 426 + i * 30;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(40, y - 4, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, 56, y + 1, 13, PALETTE.text, 'left', '700');
    text(ctx, `×${state.harvest[i]}`, 252, y + 1, 14, PALETTE.text, 'left', '800');
  }

  // Watering can meter.
  const my = 566;
  text(ctx, 'WATERING CAN', 28, my, 12, PALETTE.muted, 'left', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, 24, my + 10, 276, 18, 9); ctx.fill();
  ctx.fillStyle = PALETTE.water;
  rr(ctx, 24, my + 10, 276 * (state.player.can / CAN_MAX), 18, 9); ctx.fill();
  text(ctx, `${Math.round(state.player.can)}% — refill at the pond`, 28, my + 48, 11, state.player.can < 25 ? '#ff9d7a' : PALETTE.muted, 'left', '700');

  text(ctx, 'Move WASD / arrows · Space or click: plant,', 28, 640, 11, PALETTE.muted, 'left', '600');
  text(ctx, 'water, harvest · P pause · M mute', 28, 656, 11, PALETTE.muted, 'left', '600');
  if (muted) text(ctx, 'MUTED', 280, 132, 11, '#ff9d7a', 'right', '800');
}

function drawGarden(ctx, state) {
  // Pond along the left edge.
  const pondGrad = ctx.createLinearGradient(POND.x, 0, POND.x + POND.w, 0);
  pondGrad.addColorStop(0, '#3d8fc9');
  pondGrad.addColorStop(1, '#6fc3ef');
  ctx.fillStyle = pondGrad;
  rr(ctx, POND.x, POND.y, POND.w, POND.h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  rr(ctx, POND.x, POND.y, POND.w, POND.h, 10); ctx.stroke();
  ctx.save();
  ctx.translate(POND.x + POND.w / 2, POND.y + POND.h / 2);
  ctx.rotate(-Math.PI / 2);
  text(ctx, 'P O N D', 0, 5, 13, 'rgba(255,255,255,0.9)', 'center', '800');
  ctx.restore();

  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    const r = plotRect(i);
    // Soil: dark and damp when wet, pale when dry.
    const wet = plot.moisture / 100;
    ctx.fillStyle = `rgb(${Math.round(107 - wet * 45)},${Math.round(74 - wet * 22)},${Math.round(47 - wet * 12)})`;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (const fy of [r.y + r.h * 0.33, r.y + r.h * 0.66]) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
    }
    // Moisture dots along the bottom edge.
    ctx.fillStyle = wet > 0.5 ? '#4db2ff' : '#c9a06a';
    for (let d = 0; d < 5; d += 1) {
      ctx.beginPath(); ctx.arc(r.x + 16 + d * 14, r.y + r.h - 10, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (plot.crop) {
      const c = plotCenter(i);
      drawCrop(ctx, plot.crop.type, plot.crop.growth, c.x, c.y + 18, plot.withered);
      if (plot.crop.growth >= 1 && !plot.withered) {
        text(ctx, 'READY!', c.x, r.y + 20, 12, PALETTE.gold, 'center', '800');
      } else if (plot.withered) {
        text(ctx, 'WITHERED!', c.x, r.y + 20, 12, '#ffb08a', 'center', '800');
      }
    }
    if (plot.pest) {
      const c = plotCenter(i);
      ctx.fillStyle = '#222';
      for (const [dx, dy] of [[-14, -30], [10, -34], [0, -26]]) {
        ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, 4, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, '! APHIDS !', c.x, r.y + 20, 12, '#ff7a6b', 'center', '800');
    }
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const a = 1 - pt.age / pt.life;
    if (pt.kind === 'drop') ctx.fillStyle = `rgba(77,178,255,${a})`;
    else if (pt.kind === 'coin') ctx.fillStyle = `rgba(255,217,77,${a})`;
    else if (pt.kind === 'leaf') ctx.fillStyle = `rgba(126,200,80,${a})`;
    else ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.kind === 'coin' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, state) {
  if (!state.rainDays.has(state.day)) return;
  ctx.strokeStyle = 'rgba(160,200,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173) % 1280) + ((state.dayTime * 60) % 20);
    const y = (i * 97 + state.dayTime * 400) % 720;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18); ctx.stroke();
  }
  text(ctx, '☂ RAIN — the garden drinks for free', 640, 118, 13, '#bcd8ff', 'center', '700');
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,26,18,0.92)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(state, screen, best, opts = {}) {
    const season = SEASONS[seasonOfDay(state.day)];
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(0.55, season.sky);
    sky.addColorStop(1, season.grass);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = 'rgba(255,236,140,0.95)';
    ctx.beginPath(); ctx.arc(1180, 66, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,140,0.35)';
    ctx.beginPath(); ctx.arc(1180, 66, 38, 0, Math.PI * 2); ctx.fill();
    // Distant hills.
    ctx.fillStyle = 'rgba(90,140,70,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 720); ctx.quadraticCurveTo(320, 640, 640, 690);
    ctx.quadraticCurveTo(960, 730, 1280, 660); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();

    // Top bar.
    ctx.fillStyle = 'rgba(20,26,18,0.92)';
    ctx.fillRect(0, 0, FIELD.width, 96);
    text(ctx, 'SPROUT & SEASONS', 20, 34, 22, PALETTE.text, 'left', '800');
    text(ctx, 'a year in the garden', 20, 56, 12, PALETTE.muted, 'left', '600');
    drawCalendar(ctx, state);
    text(ctx, `🪙 ${state.coins}`, 1240, 34, 20, PALETTE.gold, 'right', '800');
    text(ctx, `SCORE ${state.score}`, 1240, 58, 13, PALETTE.text, 'right', '700');
    const goalPct = Math.min(1, state.coins / GOAL_COINS);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, 1080, 68, 160, 8, 4); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 1080, 68, 160 * goalPct, 8, 4); ctx.fill();
    text(ctx, `GOAL ${GOAL_COINS}c`, 1080, 90, 10, PALETTE.muted, 'left', '700');

    drawPanel(ctx, state, opts.muted);
    drawGarden(ctx, state);
    drawParticles(ctx, state);
    drawGardener(ctx, state.player, state.player.watering);
    drawRain(ctx, state);

    // Selected-seed hint along the bottom, clear of the beds.
    if (screen === SCREEN_PLAY) {
      const crop = CROPS[state.player.tool];
      text(ctx, `Planting: ${crop.name} — Space / click to plant, water, harvest`, 640, 706, 12, '#fff', 'center', '700');
    }

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(10,16,10,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      panel(ctx, 340, 150, 600, 420);
      text(ctx, '🌱 SPROUT & SEASONS', 640, 220, 40, PALETTE.gold, 'center', '800');
      text(ctx, 'Plant it. Water it. Harvest it before the year ends.', 640, 256, 16, PALETTE.text, 'center', '600');
      text(ctx, 'Four seasons, four crops. Each crop loves some', 640, 300, 15, PALETTE.text, 'center', '600');
      text(ctx, 'seasons and sulks in others — plant what the', 640, 324, 15, PALETTE.text, 'center', '600');
      text(ctx, 'calendar rewards. Keep the soil wet, shoo the', 640, 348, 15, PALETTE.text, 'center', '600');
      text(ctx, 'aphids, and bank 400 coins by the end of Winter.', 640, 372, 15, PALETTE.text, 'center', '600');
      text(ctx, 'WASD / arrows to walk · Space or click to work', 640, 414, 14, PALETTE.muted, 'center', '700');
      text(ctx, '1–4 pick a seed · B buy seeds · P pause · M mute', 640, 438, 14, PALETTE.muted, 'center', '700');
      text(ctx, 'PRESS ENTER OR CLICK TO START', 640, 496, 18, '#fff', 'center', '800');
      if (best > 0) text(ctx, `BEST SCORE ${best}`, 640, 530, 14, PALETTE.gold, 'center', '800');
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,16,10,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      panel(ctx, 440, 260, 400, 180);
      text(ctx, 'PAUSED', 640, 330, 36, PALETTE.text, 'center', '800');
      text(ctx, 'Press P or Enter to keep gardening', 640, 372, 15, PALETTE.muted, 'center', '600');
      text(ctx, `Day ${state.day} of 28 · ${state.coins} coins`, 640, 404, 14, PALETTE.gold, 'center', '700');
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(10,16,10,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      panel(ctx, 330, 130, 620, 460);
      text(ctx, state.won ? '🏆 BOUNTIFUL HARVEST!' : '🌾 THE YEAR IS OVER', 640, 196, 34, state.won ? PALETTE.gold : PALETTE.text, 'center', '800');
      text(ctx, state.won
        ? `You banked ${state.coins} coins — the pantry is full!`
        : `You banked ${state.coins} coins — ${GOAL_COINS} was the goal.`, 640, 232, 15, PALETTE.muted, 'center', '600');
      const rows = [
        ['Final score', String(state.score)],
        ['Coins earned', `${state.coinsEarned}`],
        ['Crops harvested', String(state.harvested)],
        ['Seeds planted', String(state.planted)],
        ['Times watered', String(state.watered)],
        ['Best score', String(Math.max(best, state.score))],
      ];
      rows.forEach(([label, value], i) => {
        const y = 286 + i * 34;
        text(ctx, label, 400, y, 16, PALETTE.text, 'left', '700');
        text(ctx, value, 880, y, 16, PALETTE.gold, 'right', '800');
      });
      text(ctx, 'PRESS ENTER OR CLICK TO PLANT A NEW YEAR', 640, 540, 16, '#fff', 'center', '800');
    }
  }
  return { draw };
}
