// Verdant Hollow — the garden itself: beds, crops, water, seasons, weather, coins and
// the harvest basket. Pure rules, no drawing: render.js paints whatever this holds.
import {
  COLS, ROWS, CROPS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS,
  STAGE_SEED, STAGE_SPROUT, STAGE_GROWING, STAGE_MATURE, STAGE_WITHERED,
  SEASON_BONUS, START_COINS, START_SEEDS,
  WEATHER_SUNNY, WEATHER_CLOUDY, WEATHER_RAINY,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_YEAR_END = 64;
export const EVENT_DENIED = 128;

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

function emptyBed() {
  return { crop: null, stage: STAGE_SEED, watered: false, growth: 0 };
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function sellPriceOf(crop, day) {
  const inSeason = crop.season !== null && seasonOf(day).id === crop.season;
  return Math.round(crop.sellPrice * (inSeason ? SEASON_BONUS : 1));
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    beds: [],
    weather: WEATHER_SUNNY,
    earned: 0,
    harvested: 0,
    planted: 0,
    yearOver: false,
    message: 'Welcome to Verdant Hollow! Pick a seed packet, then click a bed to plant.',
    messageAge: 0,
  };
  for (let i = 0; i < COLS * ROWS; i += 1) state.beds.push(emptyBed());

  function rollWeather() {
    const r = random.next();
    state.weather = r < 0.18 ? WEATHER_RAINY : r < 0.3 ? WEATHER_CLOUDY : WEATHER_SUNNY;
    if (state.weather === WEATHER_RAINY) {
      for (const bed of state.beds) bed.watered = true;
    }
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.harvest = {};
    state.beds = [];
    for (let i = 0; i < COLS * ROWS; i += 1) state.beds.push(emptyBed());
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.yearOver = false;
    state.message = 'Welcome to Verdant Hollow! Pick a seed packet, then click a bed to plant.';
    state.messageAge = 0;
    rollWeather();
  }

  function say(text) {
    state.message = text;
    state.messageAge = 0;
  }

  function plant(bedIndex, cropId) {
    const bed = state.beds[bedIndex];
    const crop = cropById(cropId);
    if (!bed || !crop) return EVENT_DENIED;
    if (bed.crop !== null) { say('That bed is already planted.'); return EVENT_DENIED; }
    if ((state.seeds[cropId] ?? 0) <= 0) { say(`No ${crop.name} seeds left — buy more in the seed shop below.`); return EVENT_DENIED; }
    state.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.stage = STAGE_SEED;
    bed.growth = 0;
    bed.watered = false;
    state.planted += 1;
    say(`${crop.name} planted. Water it so it grows by tomorrow.`);
    return EVENT_PLANT;
  }

  function water(bedIndex) {
    const bed = state.beds[bedIndex];
    if (!bed || bed.crop === null) { say('Water a planted bed — empty soil needs a seed first.'); return EVENT_DENIED; }
    if (bed.stage === STAGE_WITHERED) { say('That crop has withered. Shovel it out and plant again.'); return EVENT_DENIED; }
    if (bed.watered) { say('Already watered today.'); return EVENT_DENIED; }
    bed.watered = true;
    say('Splish! Watered. It will grow overnight.');
    return EVENT_WATER;
  }

  function shovel(bedIndex) {
    const bed = state.beds[bedIndex];
    if (!bed || bed.crop === null) { say('Nothing to clear in that bed.'); return EVENT_DENIED; }
    bed.crop = null;
    bed.stage = STAGE_SEED;
    bed.growth = 0;
    bed.watered = false;
    say('Bed cleared.');
    return EVENT_PLANT;
  }

  function harvest(bedIndex) {
    const bed = state.beds[bedIndex];
    if (!bed || bed.crop === null) { say('Nothing to harvest here.'); return EVENT_DENIED; }
    if (bed.stage !== STAGE_MATURE) { say('Not ripe yet — water it and wait for tomorrow.'); return EVENT_DENIED; }
    const crop = cropById(bed.crop);
    state.harvest[bed.crop] = (state.harvest[bed.crop] ?? 0) + 1;
    state.harvested += 1;
    bed.crop = null;
    bed.stage = STAGE_SEED;
    bed.growth = 0;
    bed.watered = false;
    say(`${crop.name} harvested! Sell the basket when you are ready.`);
    return EVENT_HARVEST;
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return EVENT_DENIED;
    if (state.coins < crop.seedPrice) { say(`Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`); return EVENT_DENIED; }
    state.coins -= crop.seedPrice;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    say(`Bought 1 ${crop.name} seed for ${crop.seedPrice}c.`);
    return EVENT_PLANT;
  }

  function sellHarvest() {
    const kinds = Object.keys(state.harvest).filter((id) => state.harvest[id] > 0);
    if (kinds.length === 0) { say('The harvest basket is empty — grow something first.'); return EVENT_DENIED; }
    let total = 0;
    for (const id of kinds) {
      const crop = cropById(id);
      total += sellPriceOf(crop, state.day) * state.harvest[id];
      state.harvest[id] = 0;
    }
    state.coins += total;
    state.earned += total;
    say(`Sold the harvest for ${total}c${kinds.some((id) => cropById(id).season === seasonOf(state.day).id) ? ' (season bonus!)' : ''}.`);
    return EVENT_SELL;
  }

  function endDay() {
    if (state.yearOver) return EVENT_DENIED;
    let grew = 0;
    let withered = 0;
    const nextSeason = seasonOf(state.day + 1);
    const seasonTurns = nextSeason.id !== seasonOf(state.day).id;
    for (const bed of state.beds) {
      if (bed.crop === null) continue;
      const crop = cropById(bed.crop);
      if (bed.stage === STAGE_WITHERED) continue;
      if (seasonTurns && crop.season !== null && crop.season !== nextSeason.id) {
        bed.stage = STAGE_WITHERED;
        withered += 1;
        continue;
      }
      if (bed.watered && bed.stage < STAGE_MATURE) {
        bed.growth += 1;
        bed.stage = bed.growth >= crop.days
          ? STAGE_MATURE
          : bed.growth === 1 ? STAGE_SPROUT : STAGE_GROWING;
        grew += 1;
      }
      bed.watered = false;
    }
    state.day += 1;
    state.messageAge = 0;
    if (state.day > TOTAL_DAYS) {
      state.yearOver = true;
      say(`The year is over! You earned ${state.earned}c and harvested ${state.harvested} crops.`);
      return EVENT_YEAR_END;
    }
    rollWeather();
    let event = EVENT_DAY;
    if (seasonTurns) {
      event |= EVENT_SEASON;
      say(`A new season: ${nextSeason.name}! ${withered > 0 ? `${withered} out-of-season crop(s) withered.` : 'In-season crops sell for +50%.'}${state.weather === WEATHER_RAINY ? ' Rain waters every bed.' : ''}`);
    } else if (state.weather === WEATHER_RAINY) {
      say(`Day ${state.day} — rain waters every bed for free.`);
    } else {
      say(`Day ${state.day} — ${grew} crop(s) grew overnight. Water what is thirsty.`);
    }
    return event;
  }

  function tick(dt) {
    state.messageAge += dt;
  }

  return { state, reset, plant, water, shovel, harvest, buySeed, sellHarvest, endDay, tick, say };
}
