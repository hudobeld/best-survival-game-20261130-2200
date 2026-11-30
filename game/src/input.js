// input.js — keyboard and mouse state. Held keys live in EF.input.keys;
// one-shot presses are queued in EF.input.pressed and drained each frame
// by the simulation, so no keystroke is ever lost between frames.

window.EF = window.EF || {};

EF.input = {
  keys: {},
  pressed: [],
  mouseX: EF.VIEW_W / 2,
  mouseY: EF.VIEW_H / 2,
  mouseDown: false,
  clicked: false,
  rightClicked: false,
};

EF.attachInput = function attachInput(canvas) {
  const input = EF.input;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) {
      e.preventDefault();
    }
    if (!input.keys[k]) input.pressed.push(k);
    input.keys[k] = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.key.toLowerCase()] = false;
  });

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * EF.VIEW_W;
    input.mouseY = ((e.clientY - r.top) / r.height) * EF.VIEW_H;
  }
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (e) => {
    toCanvas(e);
    if (e.button === 0) {
      input.mouseDown = true;
      input.clicked = true;
    }
    if (e.button === 2) input.rightClicked = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
};

// True while any of the given keys is held.
EF.keyHeld = function keyHeld() {
  for (const k of arguments) {
    if (EF.input.keys[k]) return true;
  }
  return false;
};

// Consume a one-shot press; returns true once per physical press.
EF.keyPressed = function keyPressed(k) {
  const i = EF.input.pressed.indexOf(k);
  if (i === -1) return false;
  EF.input.pressed.splice(i, 1);
  return true;
};

EF.endInputFrame = function endInputFrame() {
  EF.input.pressed.length = 0;
  EF.input.clicked = false;
  EF.input.rightClicked = false;
};
