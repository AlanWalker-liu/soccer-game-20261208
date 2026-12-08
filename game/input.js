// input.js — keyboard and mouse input.
// Keys: WASD or arrows to move, SPACE (hold) to charge a shot, X to pass,
// SHIFT to sprint. Buttons on the menu and full-time screens are mouse.

// The set of keys currently held down, by KeyboardEvent.code.
const keysDown = {};

function keyHeld(code) { return !!keysDown[code]; }

function moveVector() {
  let x = 0, y = 0;
  if (keyHeld('KeyA') || keyHeld('ArrowLeft')) x -= 1;
  if (keyHeld('KeyD') || keyHeld('ArrowRight')) x += 1;
  if (keyHeld('KeyW') || keyHeld('ArrowUp')) y -= 1;
  if (keyHeld('KeyS') || keyHeld('ArrowDown')) y += 1;
  return { x, y };
}

function sprintHeld() {
  return keyHeld('ShiftLeft') || keyHeld('ShiftRight');
}

function shootHeld() {
  return keyHeld('Space');
}

function bindInput(handlers) {
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keysDown[e.code] = true;
    ensureAudio();
    if (e.code === 'KeyX' && handlers.onPass) handlers.onPass();
    if (e.code === 'Enter' && handlers.onConfirm) handlers.onConfirm();
  });
  window.addEventListener('keyup', (e) => { keysDown[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keysDown)) keysDown[k] = false;
  });
  window.addEventListener('mousedown', () => ensureAudio());
}
