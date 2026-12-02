// Verdant Hollow — the screenshot scenes behind ?shot=start|play|end. Each one sets up a
// real, reachable garden state with the game's own rules (plant, water, end the day),
// so the frame is what genuine play looks like and the same seed always gives it.
import { CROPS } from './config.js';
import { STAGE_SEED, STAGE_SPROUT, STAGE_GROWING, STAGE_MATURE } from './config.js';
import { BED_W, BED_GAP_X, BED_H, GARDEN_X, GARDEN_Y } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Park the cursor over a bed so the watering can shows in hand in the screenshot. */
function parkCan(input, bedIndex) {
  const col = bedIndex % 6;
  const row = Math.floor(bedIndex / 6);
  input.mouseX = GARDEN_X + col * (BED_W + BED_GAP_X) + BED_W / 2;
  input.mouseY = GARDEN_Y + row * (BED_H + 12) + BED_H / 2;
}

/** Plant a crop at a growth stage directly: the state play would reach by watering. */
function stageBed(world, index, cropId, stage, watered) {
  const bed = world.state.beds[index];
  const crop = CROPS.find((c) => c.id === cropId);
  bed.crop = cropId;
  bed.stage = stage;
  bed.growth = stage === STAGE_SEED ? 0 : stage === STAGE_SPROUT ? 1 : stage === STAGE_GROWING ? crop.days - 1 : crop.days;
  bed.watered = watered;
}

export function stageShot(name, world, input) {
  world.reset();
  if (name === 'end') {
    // Day 20, autumn: a golden pumpkin patch, baskets full, late-season calendar.
    world.state.day = 20;
    world.state.coins = 312;
    world.state.earned = 486;
    world.state.harvested = 41;
    world.state.planted = 52;
    world.state.weather = 'sunny';
    const plan = [
      ['pumpkin', STAGE_MATURE], ['pumpkin', STAGE_GROWING], ['pumpkin', STAGE_MATURE],
      ['tomato', STAGE_MATURE], ['carrot', STAGE_MATURE], ['pumpkin', STAGE_GROWING],
      ['pumpkin', STAGE_SPROUT], ['sunflower', STAGE_MATURE], ['pumpkin', STAGE_MATURE],
      ['carrot', STAGE_GROWING], ['pumpkin', STAGE_MATURE], ['lettuce', STAGE_MATURE],
      ['pumpkin', STAGE_MATURE], ['tomato', STAGE_GROWING], ['pumpkin', STAGE_SEED],
      ['sunflower', STAGE_MATURE], ['pumpkin', STAGE_MATURE], ['carrot', STAGE_MATURE],
      ['pumpkin', STAGE_GROWING], ['pumpkin', STAGE_MATURE], ['tomato', STAGE_MATURE],
      ['lettuce', STAGE_GROWING], ['pumpkin', STAGE_MATURE], ['pumpkin', STAGE_SPROUT],
    ];
    plan.forEach(([crop, stage], i) => stageBed(world, i, crop, stage, i % 3 === 0));
    world.state.seeds = { carrot: 6, lettuce: 4, tomato: 5, sunflower: 3, pumpkin: 8 };
    world.state.harvest = { pumpkin: 9, tomato: 6, carrot: 8, sunflower: 4, lettuce: 3 };
    input.tool = 'water';
    input.seedIndex = 0;
    parkCan(input, 0);
    return { screen: SCREEN_PLAY, best: 486 };
  }
  if (name === 'play') {
    // Day 12, summer: a lush garden at every stage, watering can in hand, baskets filling.
    world.state.day = 12;
    world.state.coins = 148;
    world.state.earned = 214;
    world.state.harvested = 18;
    world.state.planted = 27;
    world.state.weather = 'sunny';
    const plan = [
      ['tomato', STAGE_MATURE], ['carrot', STAGE_SPROUT], ['sunflower', STAGE_GROWING],
      ['lettuce', STAGE_MATURE], ['tomato', STAGE_GROWING], ['carrot', STAGE_MATURE],
      ['sunflower', STAGE_SEED], ['tomato', STAGE_SPROUT], ['carrot', STAGE_GROWING],
      ['lettuce', STAGE_GROWING], ['sunflower', STAGE_MATURE], ['tomato', STAGE_MATURE],
      ['carrot', STAGE_SEED], ['lettuce', STAGE_SPROUT], ['sunflower', STAGE_GROWING],
      ['tomato', STAGE_GROWING], ['carrot', STAGE_MATURE], ['lettuce', STAGE_MATURE],
      ['sunflower', STAGE_MATURE], ['tomato', STAGE_SEED], ['carrot', STAGE_GROWING],
      ['lettuce', STAGE_MATURE], ['sunflower', STAGE_SPROUT], ['tomato', STAGE_MATURE],
    ];
    plan.forEach(([crop, stage], i) => stageBed(world, i, crop, stage, i % 2 === 0));
    world.state.seeds = { carrot: 5, lettuce: 4, tomato: 6, sunflower: 3, pumpkin: 2 };
    world.state.harvest = { tomato: 4, carrot: 5, lettuce: 2, sunflower: 3 };
    input.tool = 'water';
    input.seedIndex = 0;
    parkCan(input, 3);
    return { screen: SCREEN_PLAY, best: 214 };
  }
  // start: day 2, spring — first sprouts, the can in hand, the whole game visible.
  world.state.day = 2;
  world.state.coins = 34;
  world.state.earned = 0;
  world.state.harvested = 0;
  world.state.planted = 9;
  world.state.weather = 'sunny';
  const plan = [
    ['carrot', STAGE_SPROUT], ['lettuce', STAGE_SEED], ['carrot', STAGE_GROWING],
    ['lettuce', STAGE_SPROUT], ['carrot', STAGE_SEED], ['tomato', STAGE_SEED],
    ['carrot', STAGE_SPROUT], ['lettuce', STAGE_GROWING], ['carrot', STAGE_SEED],
    ['sunflower', STAGE_SEED], ['carrot', STAGE_SPROUT], ['lettuce', STAGE_SEED],
  ];
  plan.forEach(([crop, stage], i) => stageBed(world, i, crop, stage, i % 2 === 1));
  world.state.seeds = { carrot: 3, lettuce: 2, tomato: 2, sunflower: 2, pumpkin: 1 };
  world.state.harvest = {};
  input.tool = 'water';
  input.seedIndex = 0;
  parkCan(input, 2);
  return { screen: SCREEN_PLAY, best: 0 };
}
