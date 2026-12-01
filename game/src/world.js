// Sprout & Seasons — the garden simulation. Fixed-step, seeded, no Date, no Math.random:
// the same seed and the same inputs always give the same garden, which is what makes
// the screenshot scenes repeatable.
import {
  CAN_MAX, CAN_REFILL_RATE, CAN_USE, CROPS, DAY_SECONDS, DAYS_PER_SEASON,
  GOAL_COINS, GRID, POND, PLAYER, SEASONS, SEED_PACK, START_COINS, START_SEEDS,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_ERROR = 8;
export const EVENT_SHOO = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_OVER = 128;
export const EVENT_BUY = 256;

const PLOTS = GRID.rows * GRID.cols;
const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gap),
    y: GRID.y + row * (GRID.plotH + GRID.gap),
    w: GRID.plotW,
    h: GRID.plotH,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** The plot whose centre is nearest to (x, y), or -1 when none is close enough. */
export function nearestPlot(x, y) {
  let best = -1;
  let bestD = 110;
  for (let i = 0; i < PLOTS; i += 1) {
    const c = plotCenter(i);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

function seasonFactor(crop, day) {
  return crop.seasons.includes(seasonOf(day)) ? 1.5 : 0.6;
}

function sellPrice(crop, day) {
  return crop.seasons.includes(seasonOf(day)) ? Math.round(crop.sell * 1.5) : crop.sell;
}

export function createWorld(seed) {
  const state = {
    day: 1,
    dayTime: 0,
    coins: START_COINS,
    score: 0,
    coinsEarned: 0,
    seeds: [...START_SEEDS],
    harvest: [0, 0, 0, 0],
    harvested: 0,
    planted: 0,
    watered: 0,
    plots: [],
    player: { x: 700, y: 560, facing: 1, can: CAN_MAX, tool: 0, watering: 0, walking: 0 },
    particles: [],
    rainDays: new Set(),
    over: false,
    won: false,
  };

  let rng = createRandom(seed);

  function rollRainDays() {
    state.rainDays = new Set();
    for (let d = 1; d <= TOTAL_DAYS; d += 1) {
      if (rng() < 0.22) state.rainDays.add(d);
    }
  }

  function spawnParticles(kind, x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const speed = 30 + rng() * 90;
      state.particles.push({
        kind,
        x: x + (rng() - 0.5) * 40,
        y: y + (rng() - 0.5) * 16,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 40,
        life: 0.5 + rng() * 0.5,
        age: 0,
      });
    }
  }

  function maybeSpawnPest() {
    if (rng() > 0.55) return;
    const growing = [];
    for (let i = 0; i < PLOTS; i += 1) {
      const p = state.plots[i];
      if (p.crop && !p.withered && !p.pest && p.crop.growth < 1) growing.push(i);
    }
    if (growing.length === 0) return;
    state.plots[growing[Math.floor(rng() * growing.length)]].pest = true;
  }

  function endDay() {
    state.day += 1;
    state.dayTime = 0;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      return EVENT_OVER;
    }
    let events = EVENT_DAY;
    if (seasonOf(state.day) !== seasonOf(state.day - 1)) events |= EVENT_SEASON;
    maybeSpawnPest();
    return events;
  }

  /** The one action on the plot nearest the player: plant, water, harvest, shoo or clear. */
  function act() {
    const p = state.player;
    const index = nearestPlot(p.x, p.y);
    if (index < 0) return 0;
    const plot = state.plots[index];
    const c = plotCenter(index);
    if (plot.withered) {
      plot.withered = false;
      plot.crop = null;
      plot.moisture = 30;
      plot.dryTime = 0;
      spawnParticles('leaf', c.x, c.y, 6);
      return EVENT_SHOO;
    }
    if (plot.pest) {
      plot.pest = false;
      spawnParticles('spark', c.x, c.y, 8);
      return EVENT_SHOO;
    }
    if (plot.crop) {
      if (plot.crop.growth >= 1) {
        const crop = CROPS[plot.crop.type];
        const price = sellPrice(crop, state.day);
        state.coins += price;
        state.coinsEarned += price;
        state.score += price * 10;
        state.harvest[plot.crop.type] += 1;
        state.harvested += 1;
        plot.crop = null;
        plot.moisture = Math.max(plot.moisture, 40);
        plot.dryTime = 0;
        spawnParticles('coin', c.x, c.y - 10, 10);
        return EVENT_HARVEST;
      }
      if (p.can < CAN_USE) return EVENT_ERROR;
      if (plot.moisture >= 99) return EVENT_ERROR;
      p.can -= CAN_USE;
      plot.moisture = 100;
      plot.dryTime = 0;
      p.watering = 0.45;
      state.watered += 1;
      spawnParticles('drop', c.x, c.y, 12);
      return EVENT_WATER;
    }
    // Empty plot: plant the selected seed.
    const crop = CROPS[p.tool];
    if (state.seeds[p.tool] > 0) {
      state.seeds[p.tool] -= 1;
    } else if (state.coins >= crop.seedCost) {
      state.coins -= crop.seedCost;
    } else {
      return EVENT_ERROR;
    }
    plot.crop = { type: p.tool, growth: 0 };
    plot.moisture = Math.max(plot.moisture, 55);
    plot.dryTime = 0;
    state.planted += 1;
    spawnParticles('leaf', c.x, c.y, 6);
    return EVENT_PLANT;
  }

  function buySeeds() {
    const crop = CROPS[state.player.tool];
    const cost = crop.seedCost * SEED_PACK;
    if (state.coins < cost) return EVENT_ERROR;
    state.coins -= cost;
    state.seeds[state.player.tool] += SEED_PACK;
    return EVENT_BUY;
  }

  function reset() {
    state.day = 1;
    state.dayTime = 0;
    state.coins = START_COINS;
    state.score = 0;
    state.coinsEarned = 0;
    state.seeds = [...START_SEEDS];
    state.harvest = [0, 0, 0, 0];
    state.harvested = 0;
    state.planted = 0;
    state.watered = 0;
    state.plots = [];
    for (let i = 0; i < PLOTS; i += 1) {
      state.plots.push({ crop: null, moisture: 60, dryTime: 0, pest: false, withered: false });
    }
    state.player = { x: 700, y: 560, facing: 1, can: CAN_MAX, tool: 0, watering: 0, walking: 0 };
    state.particles = [];
    state.over = false;
    state.won = false;
    rng = createRandom(seed);
    // Re-seed from the world's own seed so reset() is identical every time.
    rollRainDays();
  }

  function step(dt, mx, my, actEdge, attract) {
    let events = 0;
    // Particles always age, even after the year ends.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
      if (pt.age >= pt.life) state.particles.splice(i, 1);
    }
    if (state.over) return 0;

    const p = state.player;
    if (p.watering > 0) p.watering -= dt;
    if (!attract) {
      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        const nx = mx / len;
        const ny = my / len;
        p.x += nx * PLAYER.speed * dt;
        p.y += ny * PLAYER.speed * dt;
        p.facing = nx !== 0 ? (nx > 0 ? 1 : -1) : p.facing;
        p.walking += dt;
      }
      p.x = Math.max(POND.x + POND.w + 26, Math.min(1252, p.x));
      p.y = Math.max(GRID.y + 8, Math.min(GRID.y + GRID.rows * (GRID.plotH + GRID.gap) + 6, p.y));
      // Standing in the pond refills the watering can.
      if (p.x < POND.x + POND.w + 30) p.can = Math.min(CAN_MAX, p.can + CAN_REFILL_RATE * dt);
      if (actEdge) events |= act();
    }

    const raining = state.rainDays.has(state.day);
    for (let i = 0; i < PLOTS; i += 1) {
      const plot = state.plots[i];
      if (raining) {
        plot.moisture = Math.min(100, plot.moisture + 25 * dt);
        p.can = Math.min(CAN_MAX, p.can + 30 * dt);
      } else {
        // Soil dries in ~67 s from full, so a crop watered every day or two
        // stays alive; one ignored for most of two days withers.
        plot.moisture = Math.max(0, plot.moisture - 1.5 * dt);
      }
      if (!plot.crop || plot.withered) continue;
      if (plot.moisture <= 5) {
        plot.dryTime += dt;
        if (plot.dryTime > DAY_SECONDS) {
          plot.withered = true;
          plot.crop.growth = Math.max(0, plot.crop.growth - 0.2);
          continue;
        }
      } else {
        plot.dryTime = 0;
      }
      if (plot.pest) continue;
      const crop = CROPS[plot.crop.type];
      const rate = (1 / (crop.days * DAY_SECONDS)) * seasonFactor(crop, state.day) * (plot.moisture > 20 ? 1 : 0.15);
      plot.crop.growth = Math.min(1, plot.crop.growth + rate * dt);
    }

    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) events |= endDay();
    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    act,
    buySeeds,
    nearestPlot,
    plotCenter,
    seasonOf,
    sellPrice,
    seasonFactor,
    isRaining() { return state.rainDays.has(state.day); },
    totalDays: TOTAL_DAYS,
  };
}
