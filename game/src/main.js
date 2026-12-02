// Verdant Hollow — boot and the one loop: input is read every frame, the world ticks in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and year-end.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_PLANT, EVENT_SELL, EVENT_WATER, EVENT_YEAR_END } from './world.js';
import { ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput, bedAt } from './input.js';
import { createRenderer, sellButtonRect, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

let muted = false;
let audioCtx = null;
function beep(freq, duration, type) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type ?? 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Audio is decoration; a browser without it still plays.
  }
}
function soundFor(event) {
  if (event & EVENT_PLANT) beep(520, 0.08, 'triangle');
  else if (event & EVENT_WATER) beep(300, 0.15, 'sine');
  else if (event & EVENT_HARVEST) { beep(660, 0.08, 'triangle'); setTimeout(() => beep(880, 0.12, 'triangle'), 70); }
  else if (event & EVENT_SELL) { beep(740, 0.08, 'square'); setTimeout(() => beep(990, 0.14, 'square'), 80); }
  else if (event & EVENT_DAY) beep(440, 0.1, 'sine');
}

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

const input = createInput(canvas, {
  onPlant: (bed, cropId) => soundFor(world.plant(bed, cropId)),
  onWater: (bed) => soundFor(world.water(bed)),
  onShovel: (bed) => soundFor(world.shovel(bed)),
  onHarvest: (bed) => soundFor(world.harvest(bed)),
  onToolChange: () => beep(600, 0.05, 'sine'),
  onAction: (action) => {
    if (action === ACTION_END_DAY) endDay();
    else if (action === ACTION_PAUSE) togglePause();
    else if (action === ACTION_MUTE) { muted = !muted; world.say(muted ? 'Sound off.' : 'Sound on.'); }
  },
});

let screen = SCREEN_TITLE;
let best = readBest();

function endDay() {
  if (screen !== SCREEN_PLAY) return;
  const event = world.endDay();
  soundFor(event);
  if (event & EVENT_YEAR_END) {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
  }
}

function togglePause() {
  if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_OVER) {
    world.reset();
    screen = SCREEN_TITLE;
    return;
  }
  // The Sell button lives in the side panel; its rect comes from the renderer so the
  // click lands on what is drawn (its y shifts with the basket's contents).
  const sell = sellButtonRect(world.state);
  if (x >= sell.x && x <= sell.x + sell.w && y >= sell.y && y <= sell.y + sell.h) {
    soundFor(world.sellHarvest());
  }
});

window.addEventListener('keydown', (event) => {
  if ((event.key === 'r' || event.key === 'R') && screen === SCREEN_OVER) {
    world.reset();
    screen = SCREEN_TITLE;
  }
});

function runShot(name) {
  const scene = stageShot(name, world, input);
  screen = scene.screen;
  best = scene.best;
  let painted = 0;
  function paint() {
    const hover = -1;
    renderer.draw(world.state, screen, input, best, hover);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.tick(STEP);
      accumulator -= STEP;
    }
    const hover = input.mouseX >= 0 ? bedAt(input.mouseX, input.mouseY) : -1;
    renderer.draw(world.state, screen, input, best, hover);
    status.textContent = world.state.message;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
