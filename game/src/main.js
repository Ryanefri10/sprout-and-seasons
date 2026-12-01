// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and year summary.
//
// ?seed=N fixes the garden's rain and pests. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createWorld, EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON, EVENT_SHOO, EVENT_WATER } from './world.js';
import {
  ACTION_ACT, ACTION_BUY, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE,
  ACTION_SEED0, ACTION_SEED1, ACTION_SEED2, ACTION_SEED3, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

// Debug handle the play-test reads: screen, day, coins, score, plots, can.
window.__garden = {
  get screen() { return screen; },
  get world() {
    const s = world.state;
    return {
      day: s.day, coins: s.coins, score: s.score, over: s.over, won: s.won,
      can: Math.round(s.player.can), tool: s.player.tool,
      planted: s.planted, harvested: s.harvested, watered: s.watered,
      mature: s.plots.filter((p) => p.crop && p.crop.growth >= 1).length,
      growing: s.plots.filter((p) => p.crop && p.crop.growth < 1).length,
      empty: s.plots.filter((p) => !p.crop).length,
      raining: world.isRaining(),
    };
  },
};

let screen = SCREEN_TITLE;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, scene.best, { muted: audio.isMuted() });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let clickTarget = null;
  // Space presses are taken once in handleActions and spent by the next step.
  let pendingAct = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest before Winter ends.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    audio.over();
    announce(`The year is over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_PLANT) audio.plant();
    if (events & EVENT_WATER) audio.water();
    if (events & EVENT_HARVEST) { audio.harvest(); audio.coin(); }
    if (events & EVENT_ERROR) audio.error();
    if (events & EVENT_SHOO) audio.shoo();
    if (events & EVENT_BUY) audio.coin();
    if (events & EVENT_SEASON) { audio.season(); announce(`A new season begins. Day ${world.state.day}.`); }
    else if (events & EVENT_DAY) audio.dayEnd();
    if (events & EVENT_OVER) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClickTarget();
    if (click) {
      audio.unlock();
      clickTarget = click;
      // A click on the garden is also a confirm on the title / summary screens.
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        if (screen === SCREEN_TITLE) startGame();
        else startGame();
        clickTarget = null;
        return;
      }
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      audio.unlock();
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_ACT) pendingAct = true;
    if (actions & ACTION_SEED0) world.state.player.tool = 0;
    if (actions & ACTION_SEED1) world.state.player.tool = 1;
    if (actions & ACTION_SEED2) world.state.player.tool = 2;
    if (actions & ACTION_SEED3) world.state.player.tool = 3;
    if (actions & ACTION_BUY) handleEvents(world.buySeeds());
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, 0, false, true);
      return;
    }
    let mx = 0;
    let my = 0;
    let actEdge = false;
    const keys = input.vector();
    if (keys.x !== 0 || keys.y !== 0) {
      mx = keys.x;
      my = keys.y;
      clickTarget = null;
    } else if (clickTarget) {
      const p = world.state.player;
      const dx = clickTarget.x - p.x;
      const dy = clickTarget.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 26) {
        mx = dx / dist;
        my = dy / dist;
      } else {
        actEdge = true;
        clickTarget = null;
      }
    }
    const actions = input.takeActions();
    if (actions & ACTION_ACT) pendingAct = true;
    if (pendingAct) { actEdge = true; pendingAct = false; }
    const events = world.step(STEP, mx, my, actEdge, false);
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, { muted: audio.isMuted() });
  }

  // Leaving the tab pauses a running game rather than letting crops dry unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout and Seasons. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
