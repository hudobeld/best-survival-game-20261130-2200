// main.js — boots Emberfall Hollow: grabs the canvas, builds the first
// game state, runs the frame loop, and routes title and game-over input.

window.EF = window.EF || {};

EF.startRun = function startRun(state) {
  state.mode = 'playing';
  EF.ensureAudio();
  EF.playSfx('dawn');
};

EF.boot = function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  EF.attachInput(canvas);

  let state = EF.newGame();
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  if (scene) EF.applyScene(state, scene);

  function pointIn(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function routeScreenInput() {
    if (EF.input.clicked || EF.input.pressed.length > 0) EF.ensureAudio();
    if (state.mode === 'title') {
      const startClicked = EF.input.clicked && pointIn(EF.titleStartRect(), EF.input.mouseX, EF.input.mouseY);
      if (startClicked || EF.keyPressed('enter') || EF.keyPressed(' ')) {
        EF.startRun(state);
      }
    } else if (state.mode === 'gameover') {
      const restartClicked = EF.input.clicked && pointIn(EF.restartRect(), EF.input.mouseX, EF.input.mouseY);
      if (restartClicked || EF.keyPressed('r')) {
        state = EF.newGame();
        EF.startRun(state);
      }
    }
  }

  // Leaving the tab mid-night should not cost Wren her life.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing' && !state.frozen) {
      state.mode = 'paused';
    }
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    routeScreenInput();
    EF.update(state, dt);
    EF.render(ctx, state);
    EF.renderHud(ctx, state);
    EF.endInputFrame();
    window.__efReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};

window.addEventListener('DOMContentLoaded', EF.boot);
