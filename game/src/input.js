// Harbour Lights — keyboard and mouse input, read once a frame. Arrows or
// WASD steer the skiff, Space or click fires, P pauses, 1/2/3 pick upgrades,
// Enter/Space starts and restarts instantly. Same-frame answers: a press is
// visible to the very next step, never queued behind a frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FIRE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseDown = false;
  let upgradePick = 0;

  function keyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
    if (event.key === ' ') actions |= ACTION_FIRE;
    if (event.key === '1') upgradePick = 1;
    if (event.key === '2') upgradePick = 2;
    if (event.key === '3') upgradePick = 3;
  }

  function keyUp(event) {
    keys.delete(event.key.toLowerCase());
    if (event.key === ' ') actions &= ~ACTION_FIRE;
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
  }

  function pointerDown(event) {
    pointerMove(event);
    mouseDown = true;
    actions |= ACTION_CONFIRM | ACTION_FIRE;
  }

  function pointerUp() {
    mouseDown = false;
    actions &= ~ACTION_FIRE;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);

  return {
    // -1, 0 or 1 each axis, from keys; mouse steers the skiff toward the pointer.
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      return { x, y };
    },
    mouseX() {
      return mouseX;
    },
    firing() {
      return mouseDown || keys.has(' ');
    },
    takeActions() {
      const taken = actions;
      actions &= ~ACTION_CONFIRM & ~ACTION_PAUSE;
      return taken;
    },
    takeUpgradePick() {
      const pick = upgradePick;
      upgradePick = 0;
      return pick;
    },
  };
}
