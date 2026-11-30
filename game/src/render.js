// render.js — draws the hollow: ground, gatherable nodes, built
// structures, creatures, Wren, particles, day-night light and weather.
// All art is canvas shapes in one palette; no image files are loaded.

window.EF = window.EF || {};

EF.PALETTES = {
  DAY: { ground: '#3a5c40', groundAlt: '#33523a', tuft: '#4d7a52', dark: 0 },
  DUSK: { ground: '#3d5540', groundAlt: '#354b38', tuft: '#527a4e', dark: 0.22 },
  NIGHT: { ground: '#2b3f34', groundAlt: '#25362c', tuft: '#38543f', dark: 0.42 },
  DAWN: { ground: '#3c5a41', groundAlt: '#35513a', tuft: '#557f57', dark: 0.12 },
};

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawGround(ctx, state, pal) {
  const cam = state.camera;
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
  const cell = 64;
  const x0 = Math.floor(cam.x / cell);
  const y0 = Math.floor(cam.y / cell);
  const x1 = x0 + Math.ceil(EF.VIEW_W / cell) + 1;
  const y1 = y0 + Math.ceil(EF.VIEW_H / cell) + 1;
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const n = EF.cellNoise(cx, cy, 7);
      const sx = cx * cell - cam.x;
      const sy = cy * cell - cam.y;
      if (n > 0.55) {
        ctx.fillStyle = pal.groundAlt;
        ctx.fillRect(sx, sy, cell, cell);
      }
      // Grass tufts and pebbles, fixed per cell.
      const tufts = Math.floor(EF.cellNoise(cx, cy, 11) * 3);
      ctx.strokeStyle = pal.tuft;
      ctx.lineWidth = 2;
      for (let i = 0; i < tufts; i++) {
        const gx = sx + EF.cellNoise(cx, cy, 20 + i) * cell;
        const gy = sy + EF.cellNoise(cx, cy, 40 + i) * cell;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3, gy - 7);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 5, gy - 6);
        ctx.stroke();
      }
      if (EF.cellNoise(cx, cy, 99) > 0.82) {
        circle(ctx, sx + 20, sy + 30, 3, 'rgba(200,205,200,0.35)');
      }
      if (EF.cellNoise(cx, cy, 55) > 0.9) {
        circle(ctx, sx + 44, sy + 18, 2.5, 'rgba(230,190,120,0.5)');
      }
    }
  }
  // The spawn clearing reads as worn earth.
  const cx = EF.WORLD_W / 2 - cam.x;
  const cy = EF.WORLD_H / 2 - cam.y;
  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 230);
  grad.addColorStop(0, 'rgba(122,96,62,0.35)');
  grad.addColorStop(1, 'rgba(122,96,62,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - 230, cy - 230, 460, 460);
  // World edge: a dark treeline wall.
  ctx.strokeStyle = 'rgba(10,18,14,0.8)';
  ctx.lineWidth = 10;
  ctx.strokeRect(20 - cam.x, 20 - cam.y, EF.WORLD_W - 40, EF.WORLD_H - 40);
}

function drawNode(ctx, node, sx, sy, elapsed) {
  const depleted = node.hp <= 0;
  if (node.type === 'tree') {
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(sx - 5, sy - 6, 10, 18);
    if (depleted) {
      ctx.fillStyle = '#6e4f30';
      ctx.fillRect(sx - 8, sy + 2, 16, 7);
      return;
    }
    const sway = Math.sin(elapsed * 1.3 + node.seed) * 1.5;
    circle(ctx, sx + sway, sy - 26, 24, '#2c5a36');
    circle(ctx, sx - 14 + sway, sy - 14, 16, '#356b40');
    circle(ctx, sx + 15 + sway, sy - 15, 17, '#2f633b');
    circle(ctx, sx - 4 + sway, sy - 32, 12, '#3f7d4a');
  } else if (node.type === 'rock') {
    if (depleted) {
      circle(ctx, sx - 6, sy + 4, 5, '#7c868e');
      circle(ctx, sx + 7, sy + 5, 4, '#8b959d');
      return;
    }
    ctx.fillStyle = '#8b959d';
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 10);
    ctx.lineTo(sx - 10, sy - 12);
    ctx.lineTo(sx + 6, sy - 18);
    ctx.lineTo(sx + 18, sy - 4);
    ctx.lineTo(sx + 14, sy + 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a7b1b9';
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 12);
    ctx.lineTo(sx + 6, sy - 18);
    ctx.lineTo(sx + 10, sy - 6);
    ctx.lineTo(sx - 4, sy - 4);
    ctx.closePath();
    ctx.fill();
    if (node.hp < node.maxHp) {
      ctx.strokeStyle = '#5c666e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 8);
      ctx.lineTo(sx + 2, sy + 2);
      ctx.lineTo(sx - 2, sy + 9);
      ctx.stroke();
    }
  } else if (node.type === 'reed') {
    ctx.strokeStyle = depleted ? '#5c7a4a' : '#7fae5c';
    ctx.lineWidth = 2.5;
    const h = depleted ? 12 : 30;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 5, sy + 8);
      ctx.quadraticCurveTo(sx + i * 6, sy - h * 0.5, sx + i * 7, sy - h);
      ctx.stroke();
    }
    if (!depleted) circle(ctx, sx, sy - 30, 3, '#a8c686');
  } else if (node.type === 'bush') {
    circle(ctx, sx, sy - 6, 17, depleted ? '#3d5c3a' : '#2f6b3c');
    circle(ctx, sx - 11, sy, 11, depleted ? '#355233' : '#2a5f35');
    circle(ctx, sx + 12, sy, 11, '#356b40');
    if (!depleted) {
      const berries = node.hp * 3;
      for (let i = 0; i < berries; i++) {
        const bx = sx + (EF.cellNoise(node.seed, i, 3) - 0.5) * 26;
        const by = sy - 8 + (EF.cellNoise(node.seed, i, 5) - 0.5) * 16;
        circle(ctx, bx, by, 3, '#c94f6d');
      }
    }
  } else if (node.type === 'crystal') {
    if (depleted) {
      circle(ctx, sx, sy + 4, 4, '#4d7d8a');
      return;
    }
    const pulse = 0.75 + Math.sin(elapsed * 2.4 + node.seed) * 0.25;
    ctx.fillStyle = 'rgba(111,211,231,' + (0.25 * pulse) + ')';
    circle(ctx, sx, sy - 8, 20, ctx.fillStyle);
    ctx.fillStyle = '#6fd3e7';
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy + 8);
    ctx.lineTo(sx - 3, sy - 16);
    ctx.lineTo(sx + 3, sy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a5e8f5';
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy + 8);
    ctx.lineTo(sx + 9, sy - 10);
    ctx.lineTo(sx + 13, sy + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStructure(ctx, s, sx, sy, elapsed, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  if (s.type === 'campfire') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      circle(ctx, sx + Math.cos(a) * 18, sy + Math.sin(a) * 12, 5, '#7c868e');
    }
    ctx.strokeStyle = '#5d4028';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy + 6);
    ctx.lineTo(sx + 10, sy - 2);
    ctx.moveTo(sx + 10, sy + 6);
    ctx.lineTo(sx - 10, sy - 2);
    ctx.stroke();
    const flick = Math.sin(elapsed * 11 + s.x) * 2 + Math.sin(elapsed * 23) * 1.2;
    ctx.fillStyle = '#e86a2a';
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy + 3);
    ctx.quadraticCurveTo(sx, sy - 30 - flick, sx + 12, sy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5b942';
    ctx.beginPath();
    ctx.moveTo(sx - 7, sy + 3);
    ctx.quadraticCurveTo(sx, sy - 19 - flick, sx + 7, sy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe8b0';
    circle(ctx, sx, sy - 2, 3, '#ffe8b0');
  } else if (s.type === 'barricade') {
    ctx.translate(sx, sy);
    ctx.rotate(s.angle + Math.PI / 2);
    ctx.fillStyle = '#7a5636';
    ctx.fillRect(-28, -7, 56, 14);
    ctx.fillStyle = '#8f683f';
    ctx.fillRect(-28, -7, 56, 5);
    ctx.fillStyle = '#5d4028';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 11 - 3, -7);
      ctx.lineTo(i * 11, -16);
      ctx.lineTo(i * 11 + 3, -7);
      ctx.closePath();
      ctx.fill();
    }
    if (s.hp < s.maxHp * 0.5) {
      ctx.strokeStyle = '#3f2a18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-6, 2);
      ctx.lineTo(-12, 7);
      ctx.stroke();
    }
  } else if (s.type === 'snare') {
    circle(ctx, sx, sy, 17, 'rgba(70,52,32,0.85)');
    ctx.fillStyle = '#c9c2b4';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = sx + Math.cos(a) * 9;
      const py = sy + Math.sin(a) * 9;
      ctx.beginPath();
      ctx.moveTo(px - 3, py + 4);
      ctx.lineTo(px, py - 6);
      ctx.lineTo(px + 3, py + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (s.type === 'lantern') {
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(sx - 3, sy - 26, 6, 34);
    ctx.fillRect(sx - 3, sy - 30, 14, 4);
    const glowPulse = 0.8 + Math.sin(elapsed * 3 + s.y) * 0.2;
    ctx.fillStyle = 'rgba(245,185,66,' + (0.3 * glowPulse) + ')';
    circle(ctx, sx + 9, sy - 18, 15, ctx.fillStyle);
    ctx.fillStyle = '#2c2c30';
    ctx.fillRect(sx + 4, sy - 26, 10, 15);
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(sx + 6, sy - 23, 6, 9);
  } else if (s.type === 'leanto') {
    ctx.fillStyle = '#4a6b54';
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy + 14);
    ctx.lineTo(sx, sy - 30);
    ctx.lineTo(sx + 32, sy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a5743';
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy + 14);
    ctx.lineTo(sx, sy - 30);
    ctx.lineTo(sx + 6, sy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d2b22';
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy + 14);
    ctx.lineTo(sx + 2, sy - 12);
    ctx.lineTo(sx + 16, sy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4028';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy + 14);
    ctx.lineTo(sx, sy - 30);
    ctx.lineTo(sx + 32, sy + 14);
    ctx.stroke();
  }
  ctx.restore();
  if (s.hp < s.maxHp && alpha === undefined) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(sx - 18, sy - 42, 36, 5);
    ctx.fillStyle = '#d8c9a3';
    ctx.fillRect(sx - 17, sy - 41, 34 * (s.hp / s.maxHp), 3);
  }
}

function drawPlayer(ctx, state, sx, sy) {
  const p = state.player;
  const bob = p.moving ? Math.sin(state.elapsed * 11) * 2 : Math.sin(state.elapsed * 2) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Swing arc.
  if (p.swingT > 0) {
    ctx.strokeStyle = 'rgba(255,232,176,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const range = p.hasSpear ? EF.PLAYER.spearRange : EF.PLAYER.handRange;
    ctx.arc(sx, sy, range * 0.72, p.face - 0.8, p.face + 0.8);
    ctx.stroke();
  }
  // Cloak body and hood, turned toward the aim.
  circle(ctx, sx, sy + bob * 0.4, 16, '#2e6f6a');
  ctx.strokeStyle = 'rgba(255,232,176,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy + bob * 0.4, 16, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, sx, sy + bob * 0.4 - 4, 12, '#37907f');
  ctx.fillStyle = '#e86a2a';
  ctx.fillRect(sx - 6, sy + 4 + bob * 0.4, 12, 4);
  const fx = Math.cos(p.face);
  const fy = Math.sin(p.face);
  circle(ctx, sx + fx * 5, sy - 6 + fy * 5 + bob * 0.4, 7.5, '#e8c39a');
  ctx.fillStyle = '#24524e';
  ctx.beginPath();
  ctx.arc(sx + fx * 5, sy - 8 + fy * 5 + bob * 0.4, 8, p.face + 2.2, p.face + 4.1);
  ctx.fill();
  // Tool in hand: spear or gathering stick.
  ctx.strokeStyle = '#8f683f';
  ctx.lineWidth = 3;
  const hx = sx + fx * 12;
  const hy = sy + fy * 12;
  ctx.beginPath();
  ctx.moveTo(hx - fx * 6, hy - fy * 6);
  ctx.lineTo(hx + fx * (p.hasSpear ? 26 : 14), hy + fy * (p.hasSpear ? 26 : 14));
  ctx.stroke();
  if (p.hasSpear) {
    ctx.fillStyle = '#c9d4da';
    ctx.beginPath();
    ctx.moveTo(hx + fx * 26 - fy * 4, hy + fy * 26 + fx * 4);
    ctx.lineTo(hx + fx * 36, hy + fy * 36);
    ctx.lineTo(hx + fx * 26 + fy * 4, hy + fy * 26 - fx * 4);
    ctx.closePath();
    ctx.fill();
  }
  if (p.hurtT > 0) {
    circle(ctx, sx, sy, 17, 'rgba(255,80,80,0.4)');
  }
}

function drawEnemy(ctx, state, e, sx, sy) {
  const def = EF.CREATURES[e.kind];
  const p = state.player;
  const a = EF.angleTo(e.x, e.y, p.x, p.y);
  const lunge = e.lunge > 0 ? 6 : 0;
  const lx = Math.cos(a) * lunge;
  const ly = Math.sin(a) * lunge;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 13, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(sx + lx, sy + ly);
  ctx.rotate(a);
  if (e.kind === 'gloomfang') {
    const body = e.hitT > 0 ? '#e8e3d5' : '#2e2e3d';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,205,255,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-36, -5 + Math.sin(state.elapsed * 6) * 3);
    ctx.lineTo(-22, 5);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 20, 0, 10, body);
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(17, -17);
    ctx.lineTo(21, -8);
    ctx.moveTo(14, 8);
    ctx.lineTo(17, 17);
    ctx.lineTo(21, 8);
    ctx.fill();
    circle(ctx, 24, -4, 3.2, '#ffb340');
    circle(ctx, 24, 4, 3.2, '#ffb340');
    ctx.fillStyle = '#e8e3d5';
    ctx.beginPath();
    ctx.moveTo(28, -3);
    ctx.lineTo(31, 0);
    ctx.lineTo(28, 3);
    ctx.closePath();
    ctx.fill();
  } else {
    const body = e.hitT > 0 ? '#e8e3d5' : '#6e4f30';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3620';
    for (let i = 0; i < 6; i++) {
      const px = -14 + i * 5;
      ctx.beginPath();
      ctx.moveTo(px - 3, -8);
      ctx.lineTo(px, -20);
      ctx.lineTo(px + 3, -8);
      ctx.closePath();
      ctx.fill();
    }
    circle(ctx, 18, 2, 9, body);
    ctx.fillStyle = '#c9a37a';
    ctx.beginPath();
    ctx.ellipse(26, 4, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, 20, -3, 2, '#1d1d22');
  }
  ctx.restore();
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(sx - 20, sy - def.radius - 14, 40, 5);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(sx - 19, sy - def.radius - 13, 38 * (e.hp / e.maxHp), 3);
  }
}

function drawLighting(ctx, state, pal) {
  const cam = state.camera;
  if (pal.dark > 0) {
    ctx.fillStyle = 'rgba(8,12,30,' + pal.dark + ')';
    ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
  }
  // Stars prick through the canopy gaps at night.
  if (pal.dark > 0.3) {
    for (let i = 0; i < 70; i++) {
      const sx = EF.cellNoise(i, 77, 5) * EF.VIEW_W;
      const sy = EF.cellNoise(i, 88, 9) * EF.VIEW_H * 0.7;
      const tw = 0.35 + 0.3 * Math.sin(state.elapsed * 2 + i);
      ctx.fillStyle = 'rgba(220,232,255,' + tw.toFixed(2) + ')';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of state.structures) {
    const light = EF.STRUCTURES[s.type].light;
    if (!light) continue;
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    const flick = s.type === 'campfire' ? Math.sin(state.elapsed * 9 + s.x) * 8 : 0;
    const r = light + flick;
    const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, r);
    grad.addColorStop(0, 'rgba(255,170,70,0.44)');
    grad.addColorStop(0.55, 'rgba(255,140,60,0.2)');
    grad.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  const px = state.player.x - cam.x;
  const py = state.player.y - cam.y;
  const grad = ctx.createRadialGradient(px, py, 4, px, py, 95);
  grad.addColorStop(0, 'rgba(190,220,200,0.12)');
  grad.addColorStop(1, 'rgba(190,220,200,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(px - 95, py - 95, 190, 190);
  ctx.restore();
  // Vignette.
  const v = ctx.createRadialGradient(EF.VIEW_W / 2, EF.VIEW_H / 2, EF.VIEW_H * 0.45, EF.VIEW_W / 2, EF.VIEW_H / 2, EF.VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, EF.VIEW_W, EF.VIEW_H);
}

function drawWeather(ctx, state) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(170,200,230,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = (EF.cellNoise(i, 3, 8) * EF.VIEW_W + state.elapsed * 260) % (EF.VIEW_W + 40) - 20;
      const ry = (EF.cellNoise(i, 9, 4) * EF.VIEW_H + state.elapsed * 520) % EF.VIEW_H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 13);
    }
    ctx.stroke();
  } else if (state.weather === 'fog') {
    ctx.fillStyle = 'rgba(210,222,218,0.10)';
    for (let i = 0; i < 7; i++) {
      const fx = ((EF.cellNoise(i, 21, 6) * (EF.VIEW_W + 300) + state.elapsed * 14) % (EF.VIEW_W + 300)) - 150;
      const fy = EF.cellNoise(i, 33, 2) * EF.VIEW_H;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 170, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Main render: ground, then everything standing on it sorted by depth,
// then light and weather over the top.
EF.render = function render(ctx, state) {
  const cam = state.camera;
  const pal = EF.PALETTES[EF.phaseOf(state)];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawGround(ctx, state, pal);

  const drawables = [];
  for (const node of state.nodes) {
    const sx = node.x - cam.x;
    const sy = node.y - cam.y;
    if (sx < -70 || sy < -90 || sx > EF.VIEW_W + 70 || sy > EF.VIEW_H + 70) continue;
    drawables.push({ y: node.y, draw: () => drawNode(ctx, node, sx, sy, state.elapsed) });
  }
  for (const s of state.structures) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -80 || sy < -90 || sx > EF.VIEW_W + 80 || sy > EF.VIEW_H + 80) continue;
    drawables.push({ y: s.y + (s.type === 'snare' ? -40 : 0), draw: () => drawStructure(ctx, s, sx, sy, state.elapsed) });
  }
  for (const e of state.enemies) {
    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    if (sx < -80 || sy < -80 || sx > EF.VIEW_W + 80 || sy > EF.VIEW_H + 80) continue;
    drawables.push({ y: e.y, draw: () => drawEnemy(ctx, state, e, sx, sy) });
  }
  drawables.push({
    y: state.player.y,
    draw: () => drawPlayer(ctx, state, state.player.x - cam.x, state.player.y - cam.y),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Gather highlight on the nearest node in reach.
  if (state.mode === 'playing') {
    const node = EF.nearestNode(state, 92);
    if (node) {
      ctx.strokeStyle = 'rgba(255,232,176,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(node.x - cam.x, node.y - cam.y, EF.NODES[node.type].radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Placement ghost.
  if (state.placing && state.mode === 'playing') {
    const m = EF.mouseWorld(state);
    const p = state.player;
    const d = Math.min(EF.dist(p.x, p.y, m.x, m.y), 175);
    const a = EF.angleTo(p.x, p.y, m.x, m.y);
    const gx = p.x + Math.cos(a) * d - cam.x;
    const gy = p.y + Math.sin(a) * d - cam.y;
    drawStructure(ctx, { type: state.placing, x: 0, y: 0, hp: 1, maxHp: 1, angle: a }, gx, gy, state.elapsed, 0.55);
    ctx.strokeStyle = 'rgba(255,232,176,0.7)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(gx, gy, EF.STRUCTURES[state.placing].radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Particles and floating numbers.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.t / pt.maxT);
    circle(ctx, pt.x - cam.x, pt.y - cam.y, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.t * 1.6);
    ctx.fillStyle = '#10181c';
    ctx.fillText(f.text, f.x - cam.x + 1, f.y - cam.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;

  drawLighting(ctx, state, pal);
  drawWeather(ctx, state);
  ctx.restore();
};
