// Verdant Hollow — tuning constants: the crops, the seasons, the garden bed layout,
// the prices and the canvas size. One place for every number the game balances on.
export const STEP = 1 / 60;
export const BEST_KEY = 'verdant-hollow-best';
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const COLS = 6;
export const ROWS = 4;
export const BED_W = 148;
export const BED_H = 96;
export const BED_GAP_X = 14;
export const BED_GAP_Y = 12;
export const GARDEN_X = 36;
export const GARDEN_Y = 118;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', sky: '#bfe3a8' },
  { id: 'summer', name: 'Summer', color: '#f2c14e', sky: '#f7dc8a' },
  { id: 'autumn', name: 'Autumn', color: '#e07840', sky: '#f0b27a' },
  { id: 'winter', name: 'Winter', color: '#8fb8d8', sky: '#c3d9ea' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;
export const STAGE_WITHERED = 4;

/** Crops: days to mature, seed price, base sell price, best season, palette. */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', days: 2, seedPrice: 6, sellPrice: 12, season: null, leaf: '#4d9b3a', fruit: '#e8722a' },
  { id: 'lettuce', name: 'Lettuce', days: 2, seedPrice: 8, sellPrice: 16, season: 'spring', leaf: '#7dc24a', fruit: '#a8d94e' },
  { id: 'tomato', name: 'Tomato', days: 3, seedPrice: 14, sellPrice: 30, season: 'summer', leaf: '#3f8f33', fruit: '#d63a2f' },
  { id: 'sunflower', name: 'Sunflower', days: 2, seedPrice: 10, sellPrice: 20, season: 'summer', leaf: '#4d9b3a', fruit: '#f2c14e' },
  { id: 'pumpkin', name: 'Pumpkin', days: 4, seedPrice: 20, sellPrice: 48, season: 'autumn', leaf: '#2f7d2c', fruit: '#e07840' },
];

export const SEASON_BONUS = 1.5;
export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, lettuce: 3, tomato: 2, sunflower: 2, pumpkin: 1 };

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAINY = 'rainy';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_SHOVEL = 'shovel';
export const TOOL_HARVEST = 'harvest';
