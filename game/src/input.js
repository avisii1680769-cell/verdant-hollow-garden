// Verdant Hollow — input: mouse clicks on beds and the toolbelt, number keys 1-8 to
// pick a tool, Space to end the day, P to pause, M to mute. All positions are in
// canvas pixels; the renderer owns the layout constants the clicks must match.
import {
  CROPS, COLS, ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, GARDEN_X, GARDEN_Y,
  TOOL_SEED, TOOL_WATER, TOOL_SHOVEL, TOOL_HARVEST,
} from './config.js';

export const ACTION_END_DAY = 'end-day';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const TOOLBELT_Y = 592;
const TOOLBELT_H = 64;
const TOOL_W = 118;

export function toolbeltSlotAt(x, y) {
  if (y < TOOLBELT_Y || y > TOOLBELT_Y + TOOLBELT_H) return -1;
  const slot = Math.floor((x - 24) / (TOOL_W + 8));
  return slot >= 0 && slot < 9 ? slot : -1;
}

export function bedAt(x, y) {
  const col = Math.floor((x - GARDEN_X) / (BED_W + BED_GAP_X));
  const row = Math.floor((y - GARDEN_Y) / (BED_H + BED_GAP_Y));
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const withinX = x - GARDEN_X - col * (BED_W + BED_GAP_X);
  const withinY = y - GARDEN_Y - row * (BED_H + BED_GAP_Y);
  if (withinX > BED_W || withinY > BED_H) return -1;
  return row * COLS + col;
}

export function createInput(canvas, hooks) {
  const state = {
    tool: TOOL_WATER,
    seedIndex: 0,
    mouseX: -1,
    mouseY: -1,
    mouseDown: false,
  };

  function toolForSlot(slot) {
    if (slot < 5) return { tool: TOOL_SEED, seedIndex: slot };
    if (slot === 5) return { tool: TOOL_WATER, seedIndex: 0 };
    if (slot === 6) return { tool: TOOL_SHOVEL, seedIndex: 0 };
    if (slot === 7) return { tool: TOOL_HARVEST, seedIndex: 0 };
    return null;
  }

  function useToolAt(x, y) {
    const bed = bedAt(x, y);
    if (bed >= 0) {
      if (state.tool === TOOL_SEED) hooks.onPlant(bed, CROPS[state.seedIndex].id);
      else if (state.tool === TOOL_WATER) hooks.onWater(bed);
      else if (state.tool === TOOL_SHOVEL) hooks.onShovel(bed);
      else hooks.onHarvest(bed);
      return true;
    }
    const slot = toolbeltSlotAt(x, y);
    if (slot >= 0) {
      if (slot === 8) {
        hooks.onAction(ACTION_END_DAY);
        return true;
      }
      const picked = toolForSlot(slot);
      if (picked) {
        state.tool = picked.tool;
        state.seedIndex = picked.seedIndex;
        hooks.onToolChange();
      }
      return true;
    }
    return false;
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    state.mouseX = pos.x;
    state.mouseY = pos.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(event);
    state.mouseX = pos.x;
    state.mouseY = pos.y;
    state.mouseDown = true;
    useToolAt(pos.x, pos.y);
  });
  canvas.addEventListener('mouseup', () => { state.mouseDown = false; });
  canvas.addEventListener('mouseleave', () => { state.mouseX = -1; state.mouseY = -1; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '5') {
      state.tool = TOOL_SEED;
      state.seedIndex = Number(key) - 1;
      hooks.onToolChange();
    } else if (key === '6') { state.tool = TOOL_WATER; hooks.onToolChange(); }
    else if (key === '7') { state.tool = TOOL_SHOVEL; hooks.onToolChange(); }
    else if (key === '8') { state.tool = TOOL_HARVEST; hooks.onToolChange(); }
    else if (key === ' ') { event.preventDefault(); hooks.onAction(ACTION_END_DAY); }
    else if (key === 'p' || key === 'P') hooks.onAction(ACTION_PAUSE);
    else if (key === 'm' || key === 'M') hooks.onAction(ACTION_MUTE);
  });

  return state;
}
