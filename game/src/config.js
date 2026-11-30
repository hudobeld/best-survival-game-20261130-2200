// config.js — every tuning number for Emberfall Hollow in one place:
// world size, the day cycle, item names, recipes and creature stats.

window.EF = window.EF || {};

EF.TITLE = 'Emberfall Hollow';
EF.VIEW_W = 1280;
EF.VIEW_H = 720;
EF.WORLD_W = 2600;
EF.WORLD_H = 1800;

// One full day lasts CYCLE seconds: day, dusk, night, dawn.
EF.CYCLE = 170;
EF.PHASES = [
  { name: 'DAY', until: 60 },
  { name: 'DUSK', until: 82 },
  { name: 'NIGHT', until: 145 },
  { name: 'DAWN', until: 170 },
];
EF.GOAL_NIGHTS = 3;

EF.ITEMS = {
  wood: { label: 'Wood', color: '#b07a3f' },
  stone: { label: 'Stone', color: '#9aa5ad' },
  fiber: { label: 'Fiber', color: '#7fae5c' },
  berry: { label: 'Berry', color: '#c94f6d' },
  cooked: { label: 'Cooked berry', color: '#e08a3c' },
  glow: { label: 'Glowshard', color: '#6fd3e7' },
};
EF.ITEM_ORDER = ['wood', 'stone', 'fiber', 'berry', 'cooked', 'glow'];

// Recipes shown in the crafting panel, in number-key order.
EF.RECIPES = [
  { id: 'campfire', label: 'Campfire', kind: 'build', cost: { wood: 5, stone: 3 },
    note: 'Light Gloomfangs fear. Cook + heal.' },
  { id: 'spear', label: 'Spear', kind: 'tool', cost: { wood: 4, stone: 2, fiber: 2 },
    note: 'Longer reach, much harder hits.' },
  { id: 'barricade', label: 'Barricade', kind: 'build', cost: { wood: 6 },
    note: 'A wall creatures must chew through.' },
  { id: 'snare', label: 'Spike snare', kind: 'build', cost: { wood: 4, fiber: 3 },
    note: 'Wounds and slows whatever steps on it.' },
  { id: 'lantern', label: 'Lantern post', kind: 'build', cost: { wood: 3, glow: 2 },
    note: 'Steady light without a fire to tend.' },
  { id: 'leanto', label: 'Lean-to', kind: 'build', cost: { wood: 8, fiber: 4 },
    note: 'Shelter: hunger drains slower beside it.' },
  { id: 'cook', label: 'Cook berries', kind: 'cook', cost: { berry: 1 },
    note: 'At a campfire. Far more filling than raw.' },
];

EF.STRUCTURES = {
  campfire: { label: 'Campfire', hp: 80, light: 215, radius: 22 },
  barricade: { label: 'Barricade', hp: 130, light: 0, radius: 26 },
  snare: { label: 'Spike snare', hp: 40, light: 0, radius: 20 },
  lantern: { label: 'Lantern post', hp: 60, light: 165, radius: 14 },
  leanto: { label: 'Lean-to', hp: 110, light: 0, radius: 34 },
};

EF.NODES = {
  tree: { label: 'Tree', hp: 3, yields: { wood: 2 }, radius: 20, solid: true },
  rock: { label: 'Rock', hp: 3, yields: { stone: 2 }, radius: 18, solid: true },
  reed: { label: 'Reeds', hp: 2, yields: { fiber: 2 }, radius: 14, solid: false },
  bush: { label: 'Berry bush', hp: 2, yields: { berry: 2 }, radius: 16, solid: false },
  crystal: { label: 'Glow crystal', hp: 2, yields: { glow: 1 }, radius: 13, solid: true },
};

EF.CREATURES = {
  gloomfang: { label: 'Gloomfang', hp: 55, speed: 118, damage: 10, radius: 20, score: 120 },
  thornback: { label: 'Thornback', hp: 70, speed: 88, damage: 8, radius: 22, score: 90 },
};

EF.PLAYER = {
  radius: 16,
  speed: 205,
  sprintSpeed: 305,
  maxHp: 100,
  maxHunger: 100,
  maxStamina: 100,
  hungerPerSecond: 0.52,
  handDamage: 12,
  spearDamage: 27,
  handRange: 80,
  spearRange: 112,
};

EF.WEATHERS = ['clear', 'rain', 'fog'];
