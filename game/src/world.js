// world.js — the hollow itself: a seeded random generator, small geometry
// helpers, and the layout of trees, rocks, reeds, berry bushes and glow
// crystals that Wren gathers from.

window.EF = window.EF || {};

// Deterministic RNG so every run (and every screenshot scene) lays out the
// same hollow.
EF.makeRng = function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

EF.clamp = function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
};

EF.dist = function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
};

EF.angleTo = function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
};

EF.angleDiff = function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

// A stable pseudo-random value for a world grid cell, used for ground
// texture so it never shimmers between frames.
EF.cellNoise = function cellNoise(cx, cy, salt) {
  let h = (cx * 374761393 + cy * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Scatter gatherable nodes over the world, keeping the spawn clearing open
// and berry bushes in guarded clusters.
EF.generateNodes = function generateNodes(rng) {
  const nodes = [];
  const cx = EF.WORLD_W / 2;
  const cy = EF.WORLD_H / 2;
  function place(type, x, y) {
    nodes.push({
      type, x, y,
      hp: EF.NODES[type].hp,
      maxHp: EF.NODES[type].hp,
      respawn: 0,
      seed: Math.floor(rng() * 100000),
    });
  }
  function scatter(type, count, minClear) {
    for (let i = 0; i < count; i++) {
      const x = 90 + rng() * (EF.WORLD_W - 180);
      const y = 90 + rng() * (EF.WORLD_H - 180);
      if (EF.dist(x, y, cx, cy) < minClear) continue;
      place(type, x, y);
    }
  }
  scatter('tree', 120, 150);
  scatter('rock', 55, 130);
  scatter('reed', 60, 110);
  scatter('crystal', 26, 200);
  // Berry patches: five clusters, each later guarded by a Thornback.
  const patches = [];
  for (let p = 0; p < 5; p++) {
    const px = 260 + rng() * (EF.WORLD_W - 520);
    const py = 260 + rng() * (EF.WORLD_H - 520);
    if (EF.dist(px, py, cx, cy) < 320) { p--; continue; }
    patches.push({ x: px, y: py });
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      place('bush', px + (rng() - 0.5) * 150, py + (rng() - 0.5) * 120);
    }
  }
  // A few lone bushes near spawn so the first day is kind.
  place('bush', cx + 210, cy - 140);
  place('bush', cx - 240, cy + 170);
  place('tree', cx + 150, cy + 90);
  place('rock', cx - 170, cy - 110);
  place('reed', cx + 90, cy - 190);
  return { nodes, patches };
};

// Push a circle out of every solid node and structure; returns the moved
// position. Snares and campfires are stepped over, not collided with.
EF.pushOutOfSolids = function pushOutOfSolids(state, x, y, radius) {
  for (const node of state.nodes) {
    const def = EF.NODES[node.type];
    if (!def.solid || node.hp <= 0) continue;
    const d = EF.dist(x, y, node.x, node.y);
    const min = radius + def.radius * 0.8;
    if (d > 0.001 && d < min) {
      x = node.x + ((x - node.x) / d) * min;
      y = node.y + ((y - node.y) / d) * min;
    }
  }
  for (const s of state.structures) {
    if (s.type === 'snare' || s.type === 'campfire') continue;
    const def = EF.STRUCTURES[s.type];
    const d = EF.dist(x, y, s.x, s.y);
    const min = radius + def.radius * 0.75;
    if (d > 0.001 && d < min) {
      x = s.x + ((x - s.x) / d) * min;
      y = s.y + ((y - s.y) / d) * min;
    }
  }
  return {
    x: EF.clamp(x, 30, EF.WORLD_W - 30),
    y: EF.clamp(y, 30, EF.WORLD_H - 30),
  };
};
