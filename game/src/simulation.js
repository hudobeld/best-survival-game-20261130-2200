// simulation.js — the rules of Emberfall Hollow: movement, gathering,
// combat, crafting, building, the day-night cycle, weather, creature AI
// and the win/lose conditions. Rendering lives in render.js and hud.js.

window.EF = window.EF || {};

EF.phaseOf = function phaseOf(state) {
  for (const p of EF.PHASES) {
    if (state.t < p.until) return p.name;
  }
  return 'DAWN';
};

// Map cycle time to a 24-hour clock that starts at 07:00.
EF.clockText = function clockText(state) {
  const totalMinutes = Math.floor((7 * 60 + (state.t / EF.CYCLE) * 24 * 60) % (24 * 60));
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
};

EF.newGame = function newGame() {
  const rng = EF.makeRng(20261130);
  const world = EF.generateNodes(rng);
  const state = {
    mode: 'title',
    frozen: false,
    rng,
    t: 12,
    day: 1,
    nightsSurvived: 0,
    won: false,
    victoryT: 0,
    weather: 'clear',
    weatherT: 26,
    elapsed: 0,
    score: 0,
    stats: { gathered: 0, kills: 0, built: 0 },
    player: {
      x: EF.WORLD_W / 2, y: EF.WORLD_H / 2,
      hp: EF.PLAYER.maxHp, hunger: 86, stamina: EF.PLAYER.maxStamina,
      face: 0, actionCd: 0, hurtT: 0, swingT: 0, hasSpear: false, moving: false,
    },
    inv: { wood: 0, stone: 0, fiber: 0, berry: 1, cooked: 0, glow: 0 },
    nodes: world.nodes,
    patches: world.patches,
    structures: [],
    enemies: [],
    particles: [],
    floaters: [],
    toasts: [],
    craftOpen: false,
    selectedRecipe: 0,
    placing: null,
    spawnT: 4,
    shake: 0,
    camera: { x: EF.WORLD_W / 2 - EF.VIEW_W / 2, y: EF.WORLD_H / 2 - EF.VIEW_H / 2 },
    prevPhase: 'DAY',
  };
  for (const patch of state.patches) EF.spawnThornback(state, patch);
  EF.addToast(state, 'Gather wood and stone before dark. Press C to craft.');
  return state;
};

EF.spawnThornback = function spawnThornback(state, patch) {
  const def = EF.CREATURES.thornback;
  state.enemies.push({
    kind: 'thornback', x: patch.x + 40, y: patch.y + 30,
    hp: def.hp, maxHp: def.hp, homeX: patch.x, homeY: patch.y,
    atkCd: 0, hitT: 0, slowT: 0, lunge: 0, wanderA: state.rng() * 6.28, aggro: false,
  });
};

EF.spawnGloomfang = function spawnGloomfang(state) {
  const def = EF.CREATURES.gloomfang;
  const p = state.player;
  const a = state.rng() * Math.PI * 2;
  const d = 560 + state.rng() * 160;
  const x = EF.clamp(p.x + Math.cos(a) * d, 60, EF.WORLD_W - 60);
  const y = EF.clamp(p.y + Math.sin(a) * d, 60, EF.WORLD_H - 60);
  state.enemies.push({
    kind: 'gloomfang', x, y, hp: def.hp, maxHp: def.hp,
    homeX: x, homeY: y, atkCd: 0, hitT: 0, slowT: 0, lunge: 0,
    wanderA: a, aggro: true,
  });
  EF.playSfx('growl');
};

EF.addToast = function addToast(state, text) {
  state.toasts.push({ text, t: 4.2 });
  if (state.toasts.length > 3) state.toasts.shift();
};

EF.addFloater = function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 1.1 });
};

EF.burst = function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const v = (0.3 + state.rng() * 0.7) * speed;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      t: 0.45 + state.rng() * 0.4, maxT: 0.85, color, size: 2 + state.rng() * 3,
    });
  }
};

EF.canAfford = function canAfford(state, cost) {
  for (const item in cost) {
    if (state.inv[item] < cost[item]) return false;
  }
  return true;
};

EF.payCost = function payCost(state, cost) {
  for (const item in cost) state.inv[item] -= cost[item];
};

EF.costText = function costText(cost) {
  const parts = [];
  for (const item in cost) parts.push(cost[item] + ' ' + EF.ITEMS[item].label);
  return parts.join(' + ');
};

EF.mouseWorld = function mouseWorld(state) {
  return {
    x: state.camera.x + EF.input.mouseX,
    y: state.camera.y + EF.input.mouseY,
  };
};

EF.nearestNode = function nearestNode(state, maxDist) {
  const p = state.player;
  let best = null;
  let bestD = maxDist;
  for (const node of state.nodes) {
    if (node.hp <= 0) continue;
    const d = EF.dist(p.x, p.y, node.x, node.y);
    if (d < bestD) { bestD = d; best = node; }
  }
  return best;
};

EF.nearestStructure = function nearestStructure(state, type, maxDist) {
  const p = state.player;
  let best = null;
  let bestD = maxDist;
  for (const s of state.structures) {
    if (s.type !== type) continue;
    const d = EF.dist(p.x, p.y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
};

// Light radius at a point from campfires and lanterns; Gloomfangs read it.
EF.lightAt = function lightAt(state, x, y) {
  let best = 0;
  for (const s of state.structures) {
    const light = EF.STRUCTURES[s.type].light;
    if (!light) continue;
    const d = EF.dist(x, y, s.x, s.y);
    if (d < light) best = Math.max(best, 1 - d / light);
  }
  return best;
};

EF.gather = function gather(state) {
  const p = state.player;
  if (p.actionCd > 0) return;
  const node = EF.nearestNode(state, 92);
  if (!node) return;
  p.actionCd = 0.32;
  p.swingT = 0.22;
  p.face = EF.angleTo(p.x, p.y, node.x, node.y);
  node.hp -= 1;
  const item = Object.keys(EF.NODES[node.type].yields)[0];
  state.inv[item] += 1;
  state.stats.gathered += 1;
  state.score += 5;
  EF.burst(state, node.x, node.y - 10, EF.ITEMS[item].color, 7, 90);
  EF.addFloater(state, node.x, node.y - 34, '+1 ' + EF.ITEMS[item].label, EF.ITEMS[item].color);
  EF.playSfx(node.hp <= 0 ? 'pickup' : 'gather');
  if (node.type === 'bush') {
    for (const e of state.enemies) {
      if (e.kind === 'thornback' && EF.dist(e.homeX, e.homeY, node.x, node.y) < 280) {
        if (!e.aggro) EF.addToast(state, 'A Thornback charges to defend its berries!');
        e.aggro = true;
      }
    }
  }
  if (node.hp <= 0) node.respawn = 45;
};

EF.attack = function attack(state) {
  const p = state.player;
  if (p.actionCd > 0) return;
  p.actionCd = 0.36;
  p.swingT = 0.2;
  const range = p.hasSpear ? EF.PLAYER.spearRange : EF.PLAYER.handRange;
  const damage = p.hasSpear ? EF.PLAYER.spearDamage : EF.PLAYER.handDamage;
  let best = null;
  let bestD = range + 30;
  for (const e of state.enemies) {
    const d = EF.dist(p.x, p.y, e.x, e.y);
    const a = EF.angleTo(p.x, p.y, e.x, e.y);
    if (d < bestD && Math.abs(EF.angleDiff(a, p.face)) < 1.05) {
      bestD = d;
      best = e;
    }
  }
  if (best) {
    EF.damageEnemy(state, best, damage, p.face);
  } else {
    EF.playSfx('swing');
  }
};

EF.damageEnemy = function damageEnemy(state, enemy, damage, fromAngle) {
  enemy.hp -= damage;
  enemy.hitT = 0.18;
  enemy.aggro = true;
  enemy.x += Math.cos(fromAngle) * 14;
  enemy.y += Math.sin(fromAngle) * 14;
  EF.burst(state, enemy.x, enemy.y, '#e8e3d5', 6, 110);
  EF.addFloater(state, enemy.x, enemy.y - 30, '-' + damage, '#ffd166');
  EF.playSfx('hit');
  if (enemy.hp <= 0) {
    const def = EF.CREATURES[enemy.kind];
    state.stats.kills += 1;
    state.score += def.score;
    EF.burst(state, enemy.x, enemy.y, '#c94f6d', 16, 150);
    if (enemy.kind === 'gloomfang') {
      state.inv.glow += 1;
      EF.addFloater(state, enemy.x, enemy.y - 48, '+1 Glowshard', EF.ITEMS.glow.color);
    } else if (state.rng() < 0.6) {
      state.inv.berry += 1;
      EF.addFloater(state, enemy.x, enemy.y - 48, '+1 Berry', EF.ITEMS.berry.color);
    }
    EF.addToast(state, def.label + ' defeated. +' + def.score + ' score');
    enemy.dead = true;
  }
};

EF.damagePlayer = function damagePlayer(state, damage) {
  const p = state.player;
  p.hp -= damage;
  p.hurtT = 0.4;
  state.shake = Math.max(state.shake, 7);
  EF.addFloater(state, p.x, p.y - 36, '-' + damage, '#ff6b6b');
  EF.playSfx('hurt');
  if (p.hp <= 0) {
    p.hp = 0;
    state.mode = 'gameover';
    EF.playSfx('lose');
  }
};

EF.eat = function eat(state) {
  const p = state.player;
  if (state.inv.cooked > 0) {
    state.inv.cooked -= 1;
    p.hunger = Math.min(EF.PLAYER.maxHunger, p.hunger + 38);
    p.hp = Math.min(EF.PLAYER.maxHp, p.hp + 8);
    EF.addFloater(state, p.x, p.y - 36, '+38 hunger', '#e08a3c');
    EF.playSfx('eat');
  } else if (state.inv.berry > 0) {
    state.inv.berry -= 1;
    p.hunger = Math.min(EF.PLAYER.maxHunger, p.hunger + 16);
    EF.addFloater(state, p.x, p.y - 36, '+16 hunger', '#c94f6d');
    EF.playSfx('eat');
  } else {
    EF.addToast(state, 'No food. Gather berries from bushes.');
    EF.playSfx('denied');
  }
};

EF.activateRecipe = function activateRecipe(state, index) {
  const recipe = EF.RECIPES[index];
  state.selectedRecipe = index;
  if (!EF.canAfford(state, recipe.cost)) {
    EF.addToast(state, 'Need ' + EF.costText(recipe.cost) + ' for ' + recipe.label + '.');
    EF.playSfx('denied');
    return;
  }
  if (recipe.kind === 'tool') {
    if (state.player.hasSpear) {
      EF.addToast(state, 'You already carry a spear.');
      return;
    }
    EF.payCost(state, recipe.cost);
    state.player.hasSpear = true;
    state.score += 30;
    EF.addToast(state, 'Spear crafted. Your reach and damage grow.');
    EF.playSfx('craft');
  } else if (recipe.kind === 'cook') {
    if (!EF.nearestStructure(state, 'campfire', 110)) {
      EF.addToast(state, 'Cooking needs a campfire nearby.');
      EF.playSfx('denied');
      return;
    }
    EF.payCost(state, recipe.cost);
    state.inv.cooked += 1;
    state.score += 10;
    EF.addFloater(state, state.player.x, state.player.y - 36, '+1 Cooked berry', '#e08a3c');
    EF.playSfx('craft');
  } else {
    state.placing = recipe.id;
    state.craftOpen = false;
    EF.addToast(state, 'Click to place the ' + recipe.label + ' (right-click cancels).');
  }
};

EF.placeStructure = function placeStructure(state) {
  const recipe = EF.RECIPES.find((r) => r.id === state.placing);
  if (!recipe) { state.placing = null; return; }
  if (!EF.canAfford(state, recipe.cost)) {
    EF.addToast(state, 'Not enough resources for ' + recipe.label + '.');
    EF.playSfx('denied');
    state.placing = null;
    return;
  }
  const m = EF.mouseWorld(state);
  const p = state.player;
  const d = EF.dist(p.x, p.y, m.x, m.y);
  const reach = Math.min(d, 175);
  const a = EF.angleTo(p.x, p.y, m.x, m.y);
  const x = p.x + Math.cos(a) * reach;
  const y = p.y + Math.sin(a) * reach;
  EF.payCost(state, recipe.cost);
  state.structures.push({
    type: recipe.id, x, y,
    hp: EF.STRUCTURES[recipe.id].hp,
    maxHp: EF.STRUCTURES[recipe.id].hp,
    angle: a,
  });
  state.stats.built += 1;
  state.score += 40;
  EF.burst(state, x, y, '#d8c9a3', 12, 100);
  EF.addFloater(state, x, y - 34, recipe.label + ' built', '#ffe8b0');
  EF.playSfx('build');
  state.placing = null;
};

EF.updateTime = function updateTime(state, dt) {
  state.t += dt;
  if (state.t >= EF.CYCLE) {
    state.t -= EF.CYCLE;
    state.day += 1;
  }
  const phase = EF.phaseOf(state);
  if (phase !== state.prevPhase) {
    if (phase === 'NIGHT') {
      EF.addToast(state, 'Night falls. Gloomfangs hunt — stay near firelight.');
      EF.playSfx('night');
      state.spawnT = 3;
    }
    if (phase === 'DAWN') {
      state.nightsSurvived += 1;
      state.score += 300;
      EF.playSfx('dawn');
      if (state.nightsSurvived >= EF.GOAL_NIGHTS && !state.won) {
        state.won = true;
        state.victoryT = 7;
        EF.playSfx('win');
        EF.addToast(state, 'Three nights survived. The hollow is yours — play on for score.');
      } else {
        EF.addToast(state, 'Dawn. Night ' + state.nightsSurvived + ' of ' + EF.GOAL_NIGHTS + ' survived.');
      }
    }
    state.prevPhase = phase;
  }
  state.weatherT -= dt;
  if (state.weatherT <= 0) {
    state.weatherT = 28 + state.rng() * 18;
    state.weather = EF.WEATHERS[Math.floor(state.rng() * EF.WEATHERS.length)];
  }
  if (phase === 'NIGHT') {
    state.spawnT -= dt;
    const cap = Math.min(2 + state.day, 6);
    const alive = state.enemies.filter((e) => e.kind === 'gloomfang').length;
    if (state.spawnT <= 0 && alive < cap) {
      state.spawnT = 8;
      EF.spawnGloomfang(state);
    }
  }
};

EF.updatePlayer = function updatePlayer(state, dt) {
  const p = state.player;
  const m = EF.mouseWorld(state);
  p.face = EF.angleTo(p.x, p.y, m.x, m.y);

  let mx = 0;
  let my = 0;
  if (EF.keyHeld('a', 'arrowleft')) mx -= 1;
  if (EF.keyHeld('d', 'arrowright')) mx += 1;
  if (EF.keyHeld('w', 'arrowup')) my -= 1;
  if (EF.keyHeld('s', 'arrowdown')) my += 1;
  const len = Math.sqrt(mx * mx + my * my);
  p.moving = len > 0;
  const sprinting = EF.keyHeld('shift') && p.stamina > 1 && p.moving;
  if (p.moving) {
    const speed = sprinting ? EF.PLAYER.sprintSpeed : EF.PLAYER.speed;
    p.x += (mx / len) * speed * dt;
    p.y += (my / len) * speed * dt;
    const fixed = EF.pushOutOfSolids(state, p.x, p.y, EF.PLAYER.radius);
    p.x = fixed.x;
    p.y = fixed.y;
  }
  if (sprinting) {
    p.stamina = Math.max(0, p.stamina - 24 * dt);
  } else {
    p.stamina = Math.min(EF.PLAYER.maxStamina, p.stamina + 17 * dt);
  }

  let drain = EF.PLAYER.hungerPerSecond * (sprinting ? 1.8 : 1);
  if (EF.nearestStructure(state, 'leanto', 95)) drain *= 0.5;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) {
    p.hp -= 2.4 * dt;
    if (p.hp <= 0) EF.damagePlayer(state, 1);
  } else if (EF.nearestStructure(state, 'campfire', 105) && p.hunger > 25) {
    p.hp = Math.min(EF.PLAYER.maxHp, p.hp + 1.5 * dt);
  }

  p.actionCd = Math.max(0, p.actionCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.swingT = Math.max(0, p.swingT - dt);
};

EF.updateEnemies = function updateEnemies(state, dt) {
  const p = state.player;
  const phase = EF.phaseOf(state);
  for (const e of state.enemies) {
    if (e.dead) continue;
    const def = EF.CREATURES[e.kind];
    e.atkCd = Math.max(0, e.atkCd - dt);
    e.hitT = Math.max(0, e.hitT - dt);
    e.slowT = Math.max(0, e.slowT - dt);
    e.lunge = Math.max(0, e.lunge - dt);
    const speed = def.speed * (e.slowT > 0 ? 0.45 : 1);
    const dPlayer = EF.dist(e.x, e.y, p.x, p.y);

    // Spike snares wound whatever steps on them.
    for (const s of state.structures) {
      if (s.type !== 'snare') continue;
      if (EF.dist(e.x, e.y, s.x, s.y) < 32 && e.slowT <= 0) {
        e.slowT = 2.2;
        s.hp -= 9;
        EF.damageEnemy(state, e, 20, EF.angleTo(s.x, s.y, e.x, e.y));
        if (s.hp <= 0) s.dead = true;
      }
    }
    if (e.dead) continue;

    let tx = null;
    let ty = null;
    let attackingBarricade = null;
    if (e.kind === 'gloomfang') {
      if (phase === 'DAY' || phase === 'DAWN') {
        // Daylight drives them off.
        tx = e.x + (e.x - p.x);
        ty = e.y + (e.y - p.y);
        if (dPlayer > 900) e.dead = true;
      } else {
        tx = p.x;
        ty = p.y;
        for (const s of state.structures) {
          if (s.type === 'barricade' && EF.dist(e.x, e.y, s.x, s.y) < 56) {
            attackingBarricade = s;
          }
        }
      }
    } else {
      const dHome = EF.dist(p.x, p.y, e.homeX, e.homeY);
      if (!e.aggro && dHome < 180) e.aggro = true;
      if (e.aggro && dHome < 460) {
        tx = p.x;
        ty = p.y;
      } else {
        e.aggro = false;
        e.wanderA += (state.rng() - 0.5) * dt * 2;
        tx = e.homeX + Math.cos(e.wanderA) * 60;
        ty = e.homeY + Math.sin(e.wanderA) * 45;
      }
    }

    if (attackingBarricade) {
      if (e.atkCd <= 0) {
        e.atkCd = 0.9;
        e.lunge = 0.2;
        attackingBarricade.hp -= 12;
        EF.burst(state, attackingBarricade.x, attackingBarricade.y, '#b07a3f', 6, 90);
        EF.playSfx('hit');
        if (attackingBarricade.hp <= 0) {
          attackingBarricade.dead = true;
          EF.addToast(state, 'A barricade has fallen!');
        }
      }
    } else if (tx !== null) {
      let vx = tx - e.x;
      let vy = ty - e.y;
      const d = Math.sqrt(vx * vx + vy * vy) || 1;
      vx /= d;
      vy /= d;
      // Gloomfangs shy from firelight unless badly hurt and desperate.
      if (e.kind === 'gloomfang' && e.hp > e.maxHp * 0.35) {
        const light = EF.lightAt(state, e.x, e.y);
        if (light > 0.12) {
          let nearest = null;
          let nd = 1e9;
          for (const s of state.structures) {
            if (!EF.STRUCTURES[s.type].light) continue;
            const sd = EF.dist(e.x, e.y, s.x, s.y);
            if (sd < nd) { nd = sd; nearest = s; }
          }
          if (nearest) {
            vx += ((e.x - nearest.x) / nd) * 1.6;
            vy += ((e.y - nearest.y) / nd) * 1.6;
            const vd = Math.sqrt(vx * vx + vy * vy) || 1;
            vx /= vd;
            vy /= vd;
          }
        }
      }
      const stopAt = def.radius + EF.PLAYER.radius + 4;
      if (tx !== p.x || dPlayer > stopAt) {
        e.x += vx * speed * dt;
        e.y += vy * speed * dt;
        const fixed = EF.pushOutOfSolids(state, e.x, e.y, def.radius);
        e.x = fixed.x;
        e.y = fixed.y;
      }
    }

    if (dPlayer < def.radius + EF.PLAYER.radius + 8 && e.atkCd <= 0 && phase !== 'DAY') {
      e.atkCd = 0.95;
      e.lunge = 0.22;
      EF.damagePlayer(state, def.damage);
    } else if (dPlayer < def.radius + EF.PLAYER.radius + 8 && e.atkCd <= 0 && e.kind === 'thornback' && e.aggro) {
      e.atkCd = 0.95;
      e.lunge = 0.22;
      EF.damagePlayer(state, def.damage);
    }
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
  state.structures = state.structures.filter((s) => !s.dead);
};

EF.updateNodes = function updateNodes(state, dt) {
  for (const node of state.nodes) {
    if (node.hp <= 0 && node.respawn > 0) {
      node.respawn -= dt;
      if (node.respawn <= 0) node.hp = node.maxHp;
    }
  }
};

EF.updateFx = function updateFx(state, dt) {
  for (const pt of state.particles) {
    pt.t -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.t > 0);
  for (const f of state.floaters) {
    f.t -= dt;
    f.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.t > 0);
  for (const t of state.toasts) t.t -= dt;
  state.toasts = state.toasts.filter((t) => t.t > 0);
  state.shake = Math.max(0, state.shake - 26 * dt);
  if (state.victoryT > 0) state.victoryT -= dt;
};

EF.updateCamera = function updateCamera(state, dt) {
  const p = state.player;
  const lookX = (EF.input.mouseX - EF.VIEW_W / 2) * 0.22;
  const lookY = (EF.input.mouseY - EF.VIEW_H / 2) * 0.22;
  const tx = EF.clamp(p.x + lookX - EF.VIEW_W / 2, 0, EF.WORLD_W - EF.VIEW_W);
  const ty = EF.clamp(p.y + lookY - EF.VIEW_H / 2, 0, EF.WORLD_H - EF.VIEW_H);
  const k = 1 - Math.exp(-6 * dt);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
};

EF.updatePlaying = function updatePlaying(state, dt) {
  // Panel and mode keys first, so a click on the panel never swings a tool.
  if (EF.keyPressed('c')) state.craftOpen = !state.craftOpen;
  if (EF.keyPressed('b')) {
    if (state.placing) state.placing = null;
    else state.craftOpen = true;
  }
  if (EF.keyPressed('p')) { state.mode = 'paused'; return; }
  if (EF.keyPressed('m')) EF.audio.muted = !EF.audio.muted;
  if (EF.keyPressed('q')) EF.eat(state);
  for (let i = 0; i < EF.RECIPES.length; i++) {
    if (EF.keyPressed(String(i + 1))) {
      state.selectedRecipe = i;
      state.craftOpen = true;
      EF.activateRecipe(state, i);
    }
  }
  if (EF.keyPressed('enter') && state.craftOpen) {
    EF.activateRecipe(state, state.selectedRecipe);
  }
  if (EF.input.rightClicked) {
    state.placing = null;
    state.craftOpen = false;
  }

  if (state.craftOpen && EF.input.clicked) {
    const row = EF.craftRowAt(EF.input.mouseX, EF.input.mouseY);
    if (row >= 0) {
      EF.activateRecipe(state, row);
      EF.input.clicked = false;
    }
  }

  if (state.placing && (EF.input.clicked || EF.keyPressed('e'))) {
    EF.placeStructure(state);
    EF.input.clicked = false;
  } else if (EF.keyPressed('e')) {
    EF.gather(state);
  }
  if (EF.keyPressed(' ')) EF.attack(state);
  if (EF.input.clicked && !state.craftOpen) {
    if (EF.nearestNode(state, 92)) EF.gather(state);
    else EF.attack(state);
  }

  EF.updateTime(state, dt);
  EF.updatePlayer(state, dt);
  EF.updateEnemies(state, dt);
  EF.updateNodes(state, dt);
  EF.updateFx(state, dt);
  EF.updateCamera(state, dt);
};

// Top-level update: routes by mode. Frozen screenshot scenes only animate
// effects so their composition stays exactly as staged.
EF.update = function update(state, dt) {
  state.elapsed += dt;
  if (state.frozen) {
    EF.updateFx(state, dt * 0.4);
    return;
  }
  if (state.mode === 'playing') {
    EF.updatePlaying(state, dt);
  } else if (state.mode === 'paused') {
    if (EF.keyPressed('p') || EF.keyPressed('escape')) state.mode = 'playing';
  } else if (state.mode === 'title') {
    EF.updateFx(state, dt);
    EF.updateCamera(state, dt);
  } else if (state.mode === 'gameover') {
    EF.updateFx(state, dt);
  }
};
