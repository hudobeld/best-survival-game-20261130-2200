// hud.js — everything drawn over the world: health, hunger and stamina
// bars, the clock and goal, the inventory, the crafting panel, warning
// arrows for off-screen threats, toasts, and the title, pause, victory
// and game-over screens.

window.EF = window.EF || {};

const PANEL_FILL = 'rgba(14,22,26,0.82)';
const PANEL_EDGE = '#3d6055';
const TEXT_MAIN = '#e6f0e8';
const TEXT_DIM = '#9db8ab';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL_FILL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEXT_MAIN;
  ctx.fillText(label, x, y + 11);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x + 74, y, w, 13);
  ctx.fillStyle = color;
  ctx.fillRect(x + 74, y, w * EF.clamp(value / max, 0, 1), 13);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 74, y, w, 13);
  ctx.fillStyle = TEXT_MAIN;
  ctx.fillText(String(Math.ceil(value)), x + 80 + w, y + 11);
}

function drawVitals(ctx, state) {
  panel(ctx, 14, 12, 316, 104);
  const p = state.player;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText('WREN OF THE HOLLOW', 28, 36);
  bar(ctx, 28, 46, 170, 'HEALTH', p.hp, EF.PLAYER.maxHp, '#e05252');
  bar(ctx, 28, 66, 170, 'HUNGER', p.hunger, EF.PLAYER.maxHunger, '#e08a3c');
  bar(ctx, 28, 86, 170, 'STAMINA', p.stamina, EF.PLAYER.maxStamina, '#6fae7a');
  if (p.hunger <= 20) {
    ctx.fillStyle = '#ff9a6b';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('STARVING — press Q to eat', 28, 110);
  }
}

function drawClock(ctx, state) {
  panel(ctx, EF.VIEW_W / 2 - 190, 12, 380, 66);
  const phase = EF.phaseOf(state);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = phase === 'NIGHT' ? '#a8c8f0' : '#ffe8b0';
  const weatherLabel = state.weather === 'rain' ? 'rain' : state.weather === 'fog' ? 'fog' : 'clear';
  ctx.fillText(phase + ' · DAY ' + state.day + ' · ' + EF.clockText(state) + ' · ' + weatherLabel, EF.VIEW_W / 2, 40);
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillStyle = TEXT_MAIN;
  if (state.won) {
    ctx.fillText('Three nights survived — endless now. Score ' + state.score, EF.VIEW_W / 2, 64);
  } else {
    ctx.fillText('Goal: survive ' + EF.GOAL_NIGHTS + ' nights (' + state.nightsSurvived + '/' + EF.GOAL_NIGHTS + ') · Score ' + state.score, EF.VIEW_W / 2, 64);
  }
  // Cycle progress strip.
  const x = EF.VIEW_W / 2 - 170;
  const w = 340;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, 70, w, 4);
  ctx.fillStyle = '#f5b942';
  ctx.fillRect(x, 70, w * (state.t / EF.CYCLE), 4);
}

function drawInventory(ctx, state) {
  const slotW = 118;
  const slotH = 52;
  const totalW = slotW * EF.ITEM_ORDER.length + 10 * (EF.ITEM_ORDER.length - 1);
  const x0 = (EF.VIEW_W - totalW) / 2;
  const y0 = EF.VIEW_H - slotH - 14;
  panel(ctx, x0 - 10, y0 - 8, totalW + 20, slotH + 16);
  EF.ITEM_ORDER.forEach((item, i) => {
    const x = x0 + i * (slotW + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y0, slotW, slotH);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(x, y0, slotW, slotH);
    ctx.fillStyle = EF.ITEMS[item].color;
    ctx.beginPath();
    ctx.arc(x + 18, y0 + 20, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = TEXT_MAIN;
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillText('×' + state.inv[item], x + 34, y0 + 26);
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillStyle = TEXT_DIM;
    ctx.fillText(EF.ITEMS[item].label, x + 10, y0 + 44);
  });
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText(state.player.hasSpear ? 'Tool: Spear' : 'Tool: Hands', EF.VIEW_W / 2, y0 - 16);
}

EF.craftPanelLayout = function craftPanelLayout() {
  return { x: EF.VIEW_W - 404, y: 92, w: 388, headerH: 40, rowH: 56 };
};

EF.craftRowAt = function craftRowAt(mx, my) {
  const L = EF.craftPanelLayout();
  if (mx < L.x || mx > L.x + L.w) return -1;
  const rel = my - (L.y + L.headerH);
  if (rel < 0) return -1;
  const row = Math.floor(rel / L.rowH);
  return row >= 0 && row < EF.RECIPES.length ? row : -1;
};

function drawCraftPanel(ctx, state) {
  const L = EF.craftPanelLayout();
  const h = L.headerH + L.rowH * EF.RECIPES.length + 12;
  panel(ctx, L.x, L.y, L.w, h);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText('CRAFTING', L.x + 14, L.y + 26);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = TEXT_DIM;
  ctx.fillText('number keys or click · C closes', L.x + 150, L.y + 26);
  EF.RECIPES.forEach((recipe, i) => {
    const y = L.y + L.headerH + i * L.rowH;
    const afford = EF.canAfford(state, recipe.cost);
    if (i === state.selectedRecipe) {
      ctx.fillStyle = 'rgba(245,185,66,0.16)';
      ctx.fillRect(L.x + 6, y + 3, L.w - 12, L.rowH - 6);
      ctx.strokeStyle = '#f5b942';
      ctx.strokeRect(L.x + 6, y + 3, L.w - 12, L.rowH - 6);
    }
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = afford ? TEXT_MAIN : '#7d8f86';
    ctx.fillText((i + 1) + '. ' + recipe.label, L.x + 16, y + 22);
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillStyle = afford ? '#a8d8a8' : '#e08a7a';
    ctx.fillText(EF.costText(recipe.cost), L.x + 16, y + 40);
    ctx.fillStyle = TEXT_DIM;
    ctx.font = '11px Verdana, sans-serif';
    const note = recipe.note.length > 46 ? recipe.note.slice(0, 46) + '…' : recipe.note;
    ctx.fillText(note, L.x + 170, y + 40);
    if (recipe.id === 'spear' && state.player.hasSpear) {
      ctx.fillStyle = '#a8d8a8';
      ctx.font = 'bold 12px Verdana, sans-serif';
      ctx.fillText('CARRIED', L.x + L.w - 86, y + 22);
    }
  });
}

function drawThreatArrows(ctx, state) {
  const cam = state.camera;
  for (const e of state.enemies) {
    if (!e.aggro) continue;
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx >= 0 && sx <= EF.VIEW_W && sy >= 0 && sy <= EF.VIEW_H) continue;
    if (EF.dist(e.x, e.y, state.player.x, state.player.y) > 820) continue;
    const cx = EF.VIEW_W / 2;
    const cy = EF.VIEW_H / 2;
    const a = Math.atan2(sy - cy, sx - cx);
    const ax = EF.clamp(sx, 44, EF.VIEW_W - 44);
    const ay = EF.clamp(sy, 142, EF.VIEW_H - 152);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.fillStyle = e.kind === 'gloomfang' ? '#ff6b6b' : '#f5b942';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = e.kind === 'gloomfang' ? '#ff9a9a' : '#ffd97a';
    ctx.fillText(EF.CREATURES[e.kind].label, ax, ay + 24);
  }
}

function drawToasts(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Verdana, sans-serif';
  state.toasts.forEach((toast, i) => {
    const y = EF.VIEW_H - 130 - i * 26;
    ctx.globalAlpha = Math.min(1, toast.t);
    ctx.fillStyle = 'rgba(14,22,26,0.8)';
    const w = ctx.measureText(toast.text).width + 28;
    ctx.beginPath();
    ctx.roundRect(EF.VIEW_W / 2 - w / 2, y - 19, w, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe8b0';
    ctx.fillText(toast.text, EF.VIEW_W / 2, y);
    ctx.globalAlpha = 1;
  });
}

function drawPrompt(ctx, state) {
  if (state.mode !== 'playing') return;
  let text = '';
  if (state.placing) {
    text = 'Click to place · right-click cancels';
  } else {
    const node = EF.nearestNode(state, 92);
    if (node) text = 'E — gather ' + EF.NODES[node.type].label;
  }
  if (!text) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Verdana, sans-serif';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(14,22,26,0.82)';
  ctx.beginPath();
  ctx.roundRect(EF.VIEW_W / 2 - w / 2, EF.VIEW_H - 176, w, 28, 6);
  ctx.fill();
  ctx.fillStyle = TEXT_MAIN;
  ctx.fillText(text, EF.VIEW_W / 2, EF.VIEW_H - 157);
}

EF.titleStartRect = function titleStartRect() {
  return { x: EF.VIEW_W / 2 - 150, y: 492, w: 300, h: 56 };
};

EF.restartRect = function restartRect() {
  return { x: EF.VIEW_W / 2 - 150, y: 500, w: 300, h: 56 };
};

function drawButton(ctx, rect, label) {
  ctx.fillStyle = '#2e6f6a';
  ctx.strokeStyle = '#f5b942';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 37);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,18,0.55)';
  ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillStyle = '#10181c';
  ctx.fillText('EMBERFALL HOLLOW', EF.VIEW_W / 2 + 3, 153);
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText('EMBERFALL HOLLOW', EF.VIEW_W / 2, 150);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#cfe3d4';
  ctx.fillText('Gather by day. Build by dusk. Hold the fire through the night.', EF.VIEW_W / 2, 188);
  panel(ctx, EF.VIEW_W / 2 - 330, 216, 660, 248);
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillStyle = TEXT_MAIN;
  ctx.fillText('Goal: survive 3 nights to dawn, then play on for score.', EF.VIEW_W / 2, 250);
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillStyle = TEXT_DIM;
  const lines = [
    'WASD / arrows — move        Shift — sprint        Mouse — aim',
    'E / click — gather          Space / click — attack',
    'Q — eat          C — crafting          1–7 — choose a recipe',
    'B — build mode          P — pause          M — mute',
    '',
    'Gloomfangs hunt at night but fear firelight.',
    'Thornbacks guard the berry patches by day.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, EF.VIEW_W / 2, 284 + i * 24);
  });
  drawButton(ctx, EF.titleStartRect(), 'START SURVIVING');
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = TEXT_DIM;
  ctx.fillText('or press Enter', EF.VIEW_W / 2, 576);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,8,10,0.62)';
  ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillStyle = '#ff9a9a';
  ctx.fillText('THE HOLLOW CLAIMS WREN', EF.VIEW_W / 2, 170);
  panel(ctx, EF.VIEW_W / 2 - 260, 210, 520, 250);
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText('Final score: ' + state.score, EF.VIEW_W / 2, 262);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillStyle = TEXT_MAIN;
  const rows = [
    'Nights survived: ' + state.nightsSurvived + ' of ' + EF.GOAL_NIGHTS,
    'Days reached: ' + state.day,
    'Creatures defeated: ' + state.stats.kills,
    'Resources gathered: ' + state.stats.gathered,
    'Structures built: ' + state.stats.built,
  ];
  rows.forEach((row, i) => ctx.fillText(row, EF.VIEW_W / 2, 302 + i * 30));
  drawButton(ctx, EF.restartRect(), 'TRY AGAIN');
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = TEXT_DIM;
  ctx.fillText('or press R', EF.VIEW_W / 2, 584);
}

function drawVictoryBanner(ctx, state) {
  if (state.victoryT <= 0) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = 'rgba(14,22,26,0.85)';
  ctx.beginPath();
  ctx.roundRect(EF.VIEW_W / 2 - 380, 110, 760, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe8b0';
  ctx.fillText('DAWN OF THE FOURTH DAY — YOU SURVIVED!', EF.VIEW_W / 2, 152);
}

// HUD entry point, called after the world render.
EF.renderHud = function renderHud(ctx, state) {
  if (state.mode === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawVitals(ctx, state);
  drawClock(ctx, state);
  // A pulsing red edge warns that Wren is close to falling.
  if (state.player.hp <= 25 && state.mode === 'playing') {
    const pulse = 0.25 + 0.2 * Math.sin(state.elapsed * 5);
    ctx.strokeStyle = 'rgba(255,70,70,' + pulse.toFixed(2) + ')';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, EF.VIEW_W - 10, EF.VIEW_H - 10);
  }
  drawInventory(ctx, state);
  drawThreatArrows(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  drawPrompt(ctx, state);
  drawToasts(ctx, state);
  drawVictoryBanner(ctx, state);
  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(8,14,18,0.55)';
    ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillStyle = '#ffe8b0';
    ctx.fillText('PAUSED', EF.VIEW_W / 2, EF.VIEW_H / 2);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = TEXT_DIM;
    ctx.fillText('Press P to keep surviving', EF.VIEW_W / 2, EF.VIEW_H / 2 + 34);
  }
  if (state.mode === 'gameover') drawGameOver(ctx, state);
  if (EF.audio.muted) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillStyle = TEXT_DIM;
    ctx.fillText('MUTED (M)', EF.VIEW_W - 18, 30);
  }
};
