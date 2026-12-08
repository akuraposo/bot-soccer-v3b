// Keyboard + pointer input. Held keys steer; one-shot presses (shoot, pass,
// confirm, pause) are queued as bit flags and taken once, so a press between
// two frames is never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_SHOOT = 2;
export const ACTION_PASS = 4;
export const ACTION_PAUSE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const SHOOT = new Set(['KeyJ', 'KeyZ', 'Space']);
const PASS = new Set(['KeyX', 'KeyK']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let digit = 0;

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) ||
        DOWN.has(event.code) || SPRINT.has(event.code)) held.add(event.code);
    if (event.repeat) return;
    if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (SHOOT.has(event.code)) actions |= ACTION_SHOOT;
    else if (PASS.has(event.code)) actions |= ACTION_PASS;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (event.code === 'Digit1') digit = 1;
    else if (event.code === 'Digit2') digit = 2;
    else if (event.code === 'Digit3') digit = 3;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  const has = (set) => [...set].some((c) => held.has(c));
  return {
    direction() {
      const x = (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0);
      const y = (has(DOWN) ? 1 : 0) - (has(UP) ? 1 : 0);
      return { x, y };
    },
    sprinting() { return has(SPRINT); },
    takeActions() { const t = actions; actions = 0; return t; },
    takeDigit() { const d = digit; digit = 0; return d; },
  };
}
