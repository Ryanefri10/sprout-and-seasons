// Sprout & Seasons — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One garden year: 4 seasons x 7 days. A day lasts this long in real seconds. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#bfe8c9', skyTop: '#8fd0e8', grass: '#7ec850', soil: '#6b4a2f', accent: '#ff8fb3' },
  { name: 'Summer', short: 'SUM', sky: '#cfeef7', skyTop: '#7cc8ee', grass: '#5fb53e', soil: '#7a5233', accent: '#ffd94d' },
  { name: 'Autumn', short: 'AUT', sky: '#f6ddb0', skyTop: '#e8a56b', grass: '#c98f3d', soil: '#5f4128', accent: '#ff7a3d' },
  { name: 'Winter', short: 'WIN', sky: '#dfe9f2', skyTop: '#a9c4de', grass: '#cfe0d8', soil: '#4e3a28', accent: '#9fd8ff' },
];
export const DAY_SECONDS = 40;
/** Coins to earn by the end of the year for a Bountiful Harvest. */
export const GOAL_COINS = 400;

export const PLAYER = { radius: 20, speed: 260 };

/** The garden beds: 4 rows x 5 columns of plots. */
export const GRID = { rows: 4, cols: 5, x: 372, y: 128, plotW: 168, plotH: 122, gap: 10 };
/** The pond along the garden's left edge: stand in it to refill the watering can. */
export const POND = { x: 330, y: 128, w: 34, h: 522 };

/**
 * Crops. days = days from seed to mature at full water in a neutral season.
 * seasons lists the seasons a crop loves (grows 1.5x, sells +50%); in any other
 * season it grows 0.6x. Winter-hardy Star Carrot is the only crop that loves winter.
 */
export const CROPS = [
  { key: 'sunpetal', name: 'Sunpetal', days: 2, seedCost: 2, sell: 6, waterNeed: 35, seasons: [0, 1], leaf: '#3f9e4d', bloom: '#ffd94d', fruit: '#ff9d2e' },
  { key: 'moonberry', name: 'Moonberry', days: 3, seedCost: 5, sell: 14, waterNeed: 45, seasons: [1, 2], leaf: '#2f7d5b', bloom: '#b388ff', fruit: '#7b4fd0' },
  { key: 'pumpking', name: 'Pumpking', days: 5, seedCost: 10, sell: 30, waterNeed: 55, seasons: [2], leaf: '#3e7d32', bloom: '#ff8a3d', fruit: '#e86a17' },
  { key: 'starcarrot', name: 'Star Carrot', days: 4, seedCost: 8, sell: 22, waterNeed: 40, seasons: [3, 0], leaf: '#4d8f3a', bloom: '#ffffff', fruit: '#ff7f50' },
];
export const START_SEEDS = [8, 5, 3, 4];
export const START_COINS = 20;
export const SEED_PACK = 3; // seeds bought at once with B
export const CAN_MAX = 100;
export const CAN_USE = 22; // water spent per watering
export const CAN_REFILL_RATE = 90; // per second while standing in the pond

export const PALETTE = {
  panel: '#24301f',
  panelEdge: '#4a6b3a',
  text: '#f4f1e4',
  muted: '#b9c4a8',
  gold: '#ffd94d',
  water: '#4db2ff',
  dry: '#8a6a45',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-and-seasons.best';
