// Verdant Hollow — the painter: every pixel on the canvas, from the season sky to the
// last carrot leaf. It only reads state; world.js owns the rules.
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, COLS, ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y,
  GARDEN_X, GARDEN_Y, CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS,
  STAGE_SEED, STAGE_SPROUT, STAGE_GROWING, STAGE_MATURE, STAGE_WITHERED,
  TOOL_SEED, TOOL_WATER, TOOL_SHOVEL, TOOL_HARVEST,
} from './config.js';
import { seasonOf, seasonDay, cropById, sellPriceOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOLBELT_Y = 592;
const TOOL_W = 118;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, cy, size) {
  if (stage === STAGE_SEED) {
    ctx.fillStyle = '#6b4a2f';
    for (const [dx, dy] of [[-8, 2], [0, -2], [8, 3]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === STAGE_WITHERED) {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + 8);
      ctx.quadraticCurveTo(cx + dx + 4, cy - 4, cx + dx - 2, cy - 12);
      ctx.stroke();
    }
    return;
  }
  const scale = stage === STAGE_SPROUT ? 0.55 : stage === STAGE_GROWING ? 0.85 : 1.15;
  const s = size * scale;
  drawLeaf(ctx, cx - 6, cy, s * 0.7, -0.5, crop.leaf);
  drawLeaf(ctx, cx + 6, cy, s * 0.7, 0.5, crop.leaf);
  drawLeaf(ctx, cx, cy - 4, s * 0.8, 0, crop.leaf);
  if (stage === STAGE_GROWING) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.5, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === STAGE_MATURE) {
    ctx.fillStyle = crop.fruit;
    const spots = crop.id === 'sunflower'
      ? [[0, -s * 0.55]]
      : [[-8, -s * 0.3], [8, -s * 0.35], [0, -s * 0.1]];
    for (const [dx, dy] of spots) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, crop.id === 'sunflower' ? s * 0.42 : s * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'sunflower') {
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(cx, cy - s * 0.55, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'carrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 2);
      ctx.lineTo(cx + 6, cy + 2);
      ctx.lineTo(cx, cy + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWaterCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90c2';
  roundRect(ctx, -14, -8, 26, 18, 5);
  ctx.fill();
  ctx.strokeStyle = '#2f6a94';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(26, -14);
  ctx.stroke();
  ctx.fillStyle = '#7db8dd';
  ctx.beginPath();
  ctx.arc(27, -15, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a90c2';
  ctx.fillRect(-18, -6, 5, 14);
  ctx.restore();
}

function drawDroplet(ctx, x, y) {
  ctx.fillStyle = '#5db8e8';
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 5, y + 2, x, y + 5);
  ctx.quadraticCurveTo(x - 5, y + 2, x, y - 6);
  ctx.fill();
}

/** The Sell button's canvas rect for the current basket, so clicks land on what is drawn. */
export function sellButtonRect(state) {
  let hy = GARDEN_Y + 58 + CROPS.length * 26;
  const anyHarvest = CROPS.some((c) => (state.harvest[c.id] ?? 0) > 0);
  if (!anyHarvest) hy += 26;
  return { x: 1010 + 14, y: hy + 22, w: 206, h: 40 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  function drawSky(season) {
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    g.addColorStop(0, season.sky);
    g.addColorStop(1, '#f6f1de');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function drawCalendar(state) {
    const x0 = 650;
    const y0 = 14;
    const cell = 16;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    roundRect(ctx, x0 - 8, y0 - 6, TOTAL_DAYS * cell + 16, 58, 10);
    ctx.fill();
    ctx.fillStyle = '#3a2f22';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Season calendar — 28 days", x0, y0 + 8);
    for (let d = 1; d <= TOTAL_DAYS; d += 1) {
      const season = seasonOf(d);
      const x = x0 + (d - 1) * cell;
      ctx.fillStyle = season.color;
      ctx.fillRect(x, y0 + 14, cell - 2, 16);
      if (d === state.day) {
        ctx.strokeStyle = '#2b2118';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y0 + 13, cell, 18);
      }
    }
    ctx.fillStyle = '#3a2f22';
    ctx.font = '12px sans-serif';
    let lx = x0;
    for (const s of SEASONS) {
      ctx.fillText(s.name, lx, y0 + 48);
      lx += DAYS_PER_SEASON * cell;
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 100);
    ctx.fillStyle = '#2b4a22';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Verdant Hollow', 24, 40);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#4a3a28';
    ctx.fillText('A pocket garden — plant, water, harvest, sell.', 24, 62);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#8a5a12';
    ctx.fillText(`🪙 ${state.coins}c`, 24, 90);
    ctx.fillStyle = '#3a2f22';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`Day ${state.day} / ${TOTAL_DAYS} — ${seasonOf(state.day).name} ${seasonDay(state.day)}`, 400, 36);
    const weatherLabel = state.weather === 'rainy' ? '🌧 Rainy — free water!' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
    ctx.font = '16px sans-serif';
    ctx.fillText(weatherLabel, 400, 60);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#5a4a38';
    ctx.fillText(`Best year: ${best}c earned`, 400, 84);
    drawCalendar(state);
    ctx.fillStyle = '#2f7d2c';
    roundRect(ctx, 1120, 22, 132, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('End Day ⏎', 1186, 51);
    ctx.textAlign = 'left';
  }

  function drawBeds(state, hoverBed) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const index = row * COLS + col;
        const bed = state.beds[index];
        const x = GARDEN_X + col * (BED_W + BED_GAP_X);
        const y = GARDEN_Y + row * (BED_H + BED_GAP_Y);
        ctx.fillStyle = bed.watered ? '#5d4126' : '#7a5230';
        roundRect(ctx, x, y, BED_W, BED_H, 10);
        ctx.fill();
        ctx.strokeStyle = '#4a3420';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 3; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 10, y + (BED_H / 3) * i);
          ctx.lineTo(x + BED_W - 10, y + (BED_H / 3) * i);
          ctx.stroke();
        }
        if (bed.crop !== null) {
          const crop = cropById(bed.crop);
          drawCrop(ctx, crop, bed.stage, x + BED_W / 2, y + BED_H / 2 + 6, 26);
          if (bed.stage === STAGE_MATURE) {
            ctx.fillStyle = '#fff8d0';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('RIPE!', x + BED_W / 2, y + 20);
            ctx.textAlign = 'left';
          }
          if (bed.stage === STAGE_WITHERED) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('withered', x + BED_W / 2, y + 20);
            ctx.textAlign = 'left';
          }
        }
        if (bed.watered) {
          drawDroplet(ctx, x + BED_W - 16, y + 16);
          drawDroplet(ctx, x + BED_W - 28, y + 26);
        }
        if (hoverBed === index) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          roundRect(ctx, x - 2, y - 2, BED_W + 4, BED_H + 4, 12);
          ctx.stroke();
        }
      }
    }
  }

  function drawSidePanel(state) {
    const x = 1010;
    const y = GARDEN_Y;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    roundRect(ctx, x, y, 234, 420, 12);
    ctx.fill();
    ctx.fillStyle = '#2b4a22';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('🧺 Harvest basket', x + 14, y + 30);
    let hy = y + 58;
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#3a2f22';
    let totalValue = 0;
    let anyHarvest = false;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id] ?? 0;
      if (count > 0) anyHarvest = true;
      const value = sellPriceOf(crop, state.day) * count;
      totalValue += value;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(x + 22, hy - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2f22';
      ctx.fillText(`${crop.name} × ${count}`, x + 36, hy);
      ctx.textAlign = 'right';
      ctx.fillText(`${value}c`, x + 214, hy);
      ctx.textAlign = 'left';
      hy += 26;
    }
    if (!anyHarvest) {
      ctx.fillStyle = '#7a6a58';
      ctx.fillText('Nothing harvested yet.', x + 14, hy);
      hy += 26;
    }
    ctx.fillStyle = '#8a5a12';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Basket value: ${totalValue}c`, x + 14, hy + 6);
    ctx.fillStyle = '#c65a1e';
    roundRect(ctx, x + 14, hy + 22, 206, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sell harvest', x + 117, hy + 48);
    ctx.textAlign = 'left';
    const sy = hy + 84;
    ctx.fillStyle = '#2b4a22';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Season bonus', x + 14, sy);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#3a2f22';
    const season = seasonOf(state.day);
    const bonus = CROPS.filter((c) => c.season === season.id);
    ctx.fillText(`${season.name} favourite${bonus.length > 1 ? 's' : ''}:`, x + 14, sy + 24);
    let by = sy + 44;
    for (const crop of bonus) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(x + 22, by - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2f22';
      ctx.fillText(`${crop.name} sells +50%`, x + 36, by);
      by += 24;
    }
    ctx.fillStyle = '#5a4a38';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Planted: ${state.planted}  Harvested: ${state.harvested}`, x + 14, y + 396);
  }

  function drawToolbelt(state, input) {
    ctx.fillStyle = 'rgba(43,74,34,0.92)';
    roundRect(ctx, 16, TOOLBELT_Y, 1248, 64, 12);
    ctx.fill();
    const labels = [...CROPS.map((c) => `${c.name} ${c.seedPrice}c`), 'Water', 'Shovel', 'Harvest', 'End Day'];
    for (let slot = 0; slot < 9; slot += 1) {
      const x = 24 + slot * (TOOL_W + 8);
      const selected = (slot < 5 && input.tool === TOOL_SEED && input.seedIndex === slot)
        || (slot === 5 && input.tool === TOOL_WATER)
        || (slot === 6 && input.tool === TOOL_SHOVEL)
        || (slot === 7 && input.tool === TOOL_HARVEST);
      ctx.fillStyle = selected ? '#f2c14e' : 'rgba(255,255,255,0.16)';
      roundRect(ctx, x, TOOLBELT_Y + 8, TOOL_W, 48, 8);
      ctx.fill();
      ctx.fillStyle = selected ? '#2b2118' : '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[slot], x + TOOL_W / 2, TOOLBELT_Y + 28);
      ctx.font = '12px sans-serif';
      if (slot < 5) {
        const crop = CROPS[slot];
        const count = state.seeds[crop.id] ?? 0;
        ctx.fillText(`seeds × ${count}  [${slot + 1}]`, x + TOOL_W / 2, TOOLBELT_Y + 46);
      } else if (slot === 5) ctx.fillText('water a bed  [6]', x + TOOL_W / 2, TOOLBELT_Y + 46);
      else if (slot === 6) ctx.fillText('clear a bed  [7]', x + TOOL_W / 2, TOOLBELT_Y + 46);
      else if (slot === 7) ctx.fillText('pick ripe crops  [8]', x + TOOL_W / 2, TOOLBELT_Y + 46);
      else ctx.fillText('Space: end day', x + TOOL_W / 2, TOOLBELT_Y + 46);
      ctx.textAlign = 'left';
    }
  }

  function drawMessage(state) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, 36, 548, 964, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#3a2f22';
    ctx.font = '15px sans-serif';
    ctx.fillText(state.message, 50, 569);
  }

  function drawCursorCan(input) {
    if (input.tool !== TOOL_WATER || input.mouseX < 0) return;
    drawWaterCan(ctx, input.mouseX + 18, input.mouseY - 14, 1);
    ctx.fillStyle = '#2f6a94';
    ctx.beginPath();
    ctx.arc(input.mouseX + 44, input.mouseY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(input.mouseX + 48, input.mouseY + 6, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTitleOverlay(state) {
    ctx.fillStyle = 'rgba(30,40,20,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#fdf6e0';
    roundRect(ctx, 290, 180, 700, 340, 18);
    ctx.fill();
    ctx.fillStyle = '#2b4a22';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Verdant Hollow', CANVAS_WIDTH / 2, 260);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#4a3a28';
    ctx.fillText('A pocket garden in 28 days', CANVAS_WIDTH / 2, 300);
    ctx.font = '16px sans-serif';
    ctx.fillText('Plant seeds · water them · harvest when ripe · sell at the market', CANVAS_WIDTH / 2, 340);
    ctx.fillText('In-season crops sell for +50%. Out-of-season crops wither when the season turns.', CANVAS_WIDTH / 2, 366);
    ctx.fillText('Click a seed packet, then a bed. Water can [6] · Shovel [7] · Harvest [8] · Space ends the day.', CANVAS_WIDTH / 2, 392);
    ctx.fillStyle = '#2f7d2c';
    roundRect(ctx, 540, 420, 200, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Click to start', CANVAS_WIDTH / 2, 453);
    ctx.textAlign = 'left';
  }

  function drawYearEnd(state) {
    ctx.fillStyle = 'rgba(30,40,20,0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#fdf6e0';
    roundRect(ctx, 340, 200, 600, 300, 18);
    ctx.fill();
    ctx.fillStyle = '#2b4a22';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The year is over!', CANVAS_WIDTH / 2, 280);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#4a3a28';
    ctx.fillText(`You earned ${state.earned}c across the four seasons.`, CANVAS_WIDTH / 2, 330);
    ctx.fillText(`${state.harvested} crops harvested · ${state.planted} planted.`, CANVAS_WIDTH / 2, 366);
    ctx.fillText('Press R to plant a new year.', CANVAS_WIDTH / 2, 410);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, input, best, hoverBed) {
    const season = seasonOf(state.day);
    drawSky(season);
    drawHud(state, best);
    drawBeds(state, hoverBed);
    drawSidePanel(state);
    drawMessage(state);
    drawToolbelt(state, input);
    drawCursorCan(input);
    if (screen === SCREEN_TITLE) drawTitleOverlay(state);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(30,40,20,0.55)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused — press P to resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
      ctx.textAlign = 'left';
    }
    if (screen === SCREEN_OVER) drawYearEnd(state);
  }

  return { draw };
}
