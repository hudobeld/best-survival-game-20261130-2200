// scenes.js — staged, deterministic game states used for screenshots.
// Each scene is a real state of the game (same update and render code),
// frozen at a composed moment: ?scene=cover, ?scene=crafting,
// ?scene=title or ?scene=gameover.

window.EF = window.EF || {};

EF.SCENE_NAMES = ['cover', 'crafting', 'title', 'gameover'];

function placeStructure(state, type, x, y, angle) {
  state.structures.push({
    type, x, y,
    hp: EF.STRUCTURES[type].hp,
    maxHp: EF.STRUCTURES[type].hp,
    angle: angle || 0,
  });
}

function addNode(state, type, x, y) {
  state.nodes.push({
    type, x, y,
    hp: EF.NODES[type].hp,
    maxHp: EF.NODES[type].hp,
    respawn: 0,
    seed: 4242,
  });
}

function addEnemy(state, kind, x, y, hp) {
  const def = EF.CREATURES[kind];
  state.enemies.push({
    kind, x, y, hp, maxHp: def.hp,
    homeX: x, homeY: y,
    atkCd: 0, hitT: 0, slowT: 0, lunge: 0, wanderA: 0, aggro: true,
  });
}

function centerCamera(state) {
  state.camera.x = EF.clamp(state.player.x - EF.VIEW_W / 2, 0, EF.WORLD_W - EF.VIEW_W);
  state.camera.y = EF.clamp(state.player.y - EF.VIEW_H / 2, 0, EF.WORLD_H - EF.VIEW_H);
}

function baseCamp(state) {
  state.player.x = 1300;
  state.player.y = 900;
  placeStructure(state, 'campfire', 1232, 962, 0);
  placeStructure(state, 'leanto', 1178, 818, 0);
  placeStructure(state, 'lantern', 1362, 828, 0);
  placeStructure(state, 'barricade', 1422, 922, -0.2);
  placeStructure(state, 'snare', 1402, 1012, 0);
  addNode(state, 'tree', 1146, 996);
  addNode(state, 'bush', 1452, 786);
  addNode(state, 'crystal', 1108, 862);
  addNode(state, 'rock', 1206, 1046);
}

EF.applyScene = function applyScene(state, name) {
  state.toasts.length = 0;
  state.frozen = true;
  if (name === 'cover') {
    baseCamp(state);
    state.mode = 'playing';
    state.t = 106;
    state.prevPhase = 'NIGHT';
    state.day = 2;
    state.nightsSurvived = 1;
    state.weather = 'rain';
    state.score = 1240;
    state.stats = { gathered: 47, kills: 4, built: 5 };
    state.player.hp = 82;
    state.player.hunger = 64;
    state.player.stamina = 78;
    state.player.hasSpear = true;
    state.player.face = -0.22;
    state.inv = { wood: 14, stone: 6, fiber: 5, berry: 3, cooked: 2, glow: 4 };
    addEnemy(state, 'gloomfang', 1488, 858, 43);
    addEnemy(state, 'gloomfang', 1092, 982, 55);
    EF.addFloater(state, 1488, 818, '-12', '#ffd166');
    EF.addFloater(state, 1158, 918, 'Cooked berry ready', '#e08a3c');
    EF.addToast(state, 'A Gloomfang circles the firelight!');
    EF.burst(state, 1232, 950, '#f5b942', 10, 60);
  } else if (name === 'crafting') {
    state.mode = 'playing';
    state.t = 70;
    state.prevPhase = 'DUSK';
    state.day = 1;
    state.nightsSurvived = 0;
    state.weather = 'clear';
    state.score = 320;
    state.stats = { gathered: 21, kills: 1, built: 1 };
    state.player.x = 1200;
    state.player.y = 850;
    state.player.hp = 91;
    state.player.hunger = 73;
    state.player.stamina = 88;
    state.player.face = 2.6;
    state.player.swingT = 0.15;
    state.inv = { wood: 9, stone: 4, fiber: 3, berry: 2, cooked: 0, glow: 1 };
    state.craftOpen = true;
    state.selectedRecipe = 0;
    placeStructure(state, 'barricade', 1264, 926, 0.4);
    addNode(state, 'tree', 1122, 882);
    addNode(state, 'bush', 1362, 822);
    addNode(state, 'reed', 1086, 786);
    addEnemy(state, 'thornback', 1332, 792, 70);
    EF.burst(state, 1122, 862, '#b07a3f', 8, 90);
    EF.addFloater(state, 1122, 842, '+1 Wood', '#b07a3f');
    EF.addToast(state, 'Dusk soon — craft a campfire before dark.');
  } else if (name === 'title') {
    baseCamp(state);
    state.mode = 'title';
    state.t = 26;
    state.prevPhase = 'DAY';
    state.weather = 'clear';
    state.player.face = 0.4;
  } else if (name === 'gameover') {
    baseCamp(state);
    state.mode = 'gameover';
    state.t = 118;
    state.prevPhase = 'NIGHT';
    state.day = 3;
    state.nightsSurvived = 2;
    state.weather = 'fog';
    state.score = 1860;
    state.stats = { gathered: 64, kills: 7, built: 6 };
    state.player.hp = 0;
    state.player.hunger = 18;
    state.player.hasSpear = true;
    state.inv = { wood: 4, stone: 2, fiber: 1, berry: 0, cooked: 0, glow: 3 };
    addEnemy(state, 'gloomfang', 1408, 862, 38);
  }
  centerCamera(state);
  return state;
};
