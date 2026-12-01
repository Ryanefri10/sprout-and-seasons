// Keyboard and pointer input. Held keys give a steering vector; one-shot presses
// (confirm, pause, mute, seed select, buy) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.
// A mouse click sets a walk target (the player strolls there) and queues an action
// for when the player arrives at a plot.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_BUY = 8;
export const ACTION_ACT = 16;
export const ACTION_SEED0 = 32;
export const ACTION_SEED1 = 64;
export const ACTION_SEED2 = 128;
export const ACTION_SEED3 = 256;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const BUY = new Set(['KeyB']);
const ACT = new Set(['Space']);
const SEED_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  const pointer = { x: 0, y: 0, down: false };
  let clickTarget = null;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (BUY.has(event.code)) { if (!event.repeat) actions |= ACTION_BUY; }
    else if (ACT.has(event.code)) { if (!event.repeat) actions |= ACTION_ACT; }
    else if (event.code in SEED_KEYS) { if (!event.repeat) actions |= [ACTION_SEED0, ACTION_SEED1, ACTION_SEED2, ACTION_SEED3][SEED_KEYS[event.code]]; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false;
    pointer.down = false;
  });

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }
  target.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x; pointer.y = p.y; pointer.down = true;
    clickTarget = { x: p.x, y: p.y };
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x; pointer.y = p.y;
  });
  target.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    /** Steering vector from held keys, each component -1, 0 or 1. */
    vector() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest click's logical position, or null; consumed by takeClickTarget. */
    takeClickTarget() {
      const taken = clickTarget;
      clickTarget = null;
      return taken;
    },
    pointer,
  };
}
