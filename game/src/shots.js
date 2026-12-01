// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real
// rules forward from a fresh world for a fixed number of days, steered by a simple
// autopilot (refill the can at the pond, harvest what is ripe, shoo aphids, water the
// thirsty, plant what the season loves), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { CROPS, GRID, POND, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { nearestPlot, plotCenter } from './world.js';

const STEPS_PER_DAY = 40 / STEP;

/** The seed the autopilot plants: the fastest loved crop it can afford or already owns. */
function pickSeed(state) {
  const season = Math.min(3, Math.floor((state.day - 1) / 7));
  let best = -1;
  let bestRate = -1;
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const loved = crop.seasons.includes(season);
    const rate = (loved ? crop.sell * 1.5 : crop.sell) / crop.days;
    const owned = state.seeds[i] > 0 || state.coins >= crop.seedCost;
    if (owned && rate > bestRate) { bestRate = rate; best = i; }
  }
  return best;
}

/**
 * Drive the world for up to `maxDays` days. Options: harvest (whether ripe crops are
 * picked) and stopAfterHarvests (stop once this many harvests happen, for the harvest
 * scene's fresh coin burst). Returns the day the drive stopped on.
 */
function drive(world, maxDays, opts = {}) {
  const state = world.state;
  const harvestOn = opts.harvest !== false;
  const stopAfter = opts.stopAfterHarvests ?? Infinity;
  const startHarvests = state.harvested;
  let target = null; // {x, y, kind}
  let acted = false;
  const totalSteps = Math.floor(maxDays * STEPS_PER_DAY);
  for (let step = 0; step < totalSteps; step += 1) {
    if (state.over) break;
    if (state.harvested - startHarvests >= stopAfter) break;
    if (!target) {
      const p = state.player;
      // 1. The can is nearly empty: go to the pond.
      if (p.can < 30) {
        target = { x: POND.x + POND.w + 4, y: Math.max(GRID.y + 20, Math.min(640, p.y)), kind: 'pond' };
      } else {
        // 2. A ripe crop, a pest, a thirsty crop, an empty bed — in that order.
        let mature = -1;
        let pest = -1;
        let thirsty = -1;
        let thirstiest = 101;
        let empty = -1;
        for (let i = 0; i < state.plots.length; i += 1) {
          const plot = state.plots[i];
          if (plot.withered) { if (empty < 0) empty = i; continue; }
          if (!plot.crop) { if (empty < 0) empty = i; continue; }
          if (plot.pest && pest < 0) pest = i;
          else if (plot.crop.growth >= 1 && mature < 0) mature = i;
          // A ripe crop is never "thirsty": acting on it harvests it, so the
          // no-harvest stretches of the play/harvest scenes must not target it.
          // Water the driest bed first, so no crop is left dry for a full day.
          else if (plot.crop.growth < 1 && plot.moisture < 60 && plot.moisture < thirstiest) {
            thirstiest = plot.moisture;
            thirsty = i;
          }
        }
        if (harvestOn && mature >= 0) {
          const c = plotCenter(mature);
          target = { x: c.x, y: c.y, kind: 'act' };
        } else if (pest >= 0) {
          const c = plotCenter(pest);
          target = { x: c.x, y: c.y, kind: 'act' };
        } else if (thirsty >= 0) {
          const c = plotCenter(thirsty);
          target = { x: c.x, y: c.y, kind: 'act' };
        } else if (empty >= 0) {
          const seed = pickSeed(state);
          if (seed < 0) {
            target = { x: 700, y: 400, kind: 'idle' };
          } else {
            state.player.tool = seed;
            const c = plotCenter(empty);
            target = { x: c.x, y: c.y, kind: 'act' };
          }
        } else {
          target = { x: 700, y: 400, kind: 'idle' };
        }
      }
      acted = false;
    }
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    let actEdge = false;
    let mx = 0;
    let my = 0;
    if (target.kind === 'pond') {
      if (state.player.x < POND.x + POND.w + 30) {
        // Standing in the pond: wait until the can is full, then pick a new job.
        if (state.player.can >= 99) target = null;
      } else if (dist > 4) {
        mx = dx / dist;
        my = dy / dist;
      }
    } else if (dist > 42) {
      mx = dx / dist;
      my = dy / dist;
    } else if (target.kind === 'act' && !acted) {
      actEdge = true;
      acted = true;
    } else {
      target = null;
    }
    world.step(STEP, mx, my, actEdge, false);
    if (acted && target && target.kind === 'act') target = null;
  }
  return state.day;
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Eight days of normal play, then a stretch without picking, so ripe crops stand
    // beside sprouts and mid-growth plants: every stage on one screen.
    drive(world, 8, { harvest: true });
    drive(world, 1.5, { harvest: false });
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'harvest') {
    // Grow a full garden first without picking, so several crops stand ripe at once,
    // then pick two and freeze on the fresh coin burst.
    drive(world, 10, { harvest: false });
    drive(world, 3, { harvest: true, stopAfterHarvests: 2 });
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    drive(world, 28, { harvest: true });
    // The year always ends by day 28; if the drive somehow stopped short, keep
    // stepping until the summary screen is real.
    for (let i = 0; i < 60 && !world.state.over; i += 1) world.step(STEP, 0, 0, false, false);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  drive(world, 5, { harvest: true });
  return { screen: SCREEN_TITLE, best: 0 };
}
