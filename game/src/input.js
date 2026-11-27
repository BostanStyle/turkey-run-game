// Keyboard and mouse for the farmyard run. Jump is an edge (it fires once
// per press), duck is held, and confirm / pause / restart are edges too.
// Space, the up arrow and W jump; the down arrow and S duck; a click or a
// tap jumps, and on the title or end screen it starts the run.
import { STEP } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

/** How long a jump press stays live, so a slightly early press still jumps. */
const JUMP_BUFFER_SECONDS = 0.12;

export function createInput(canvas) {
  let jumpBuffer = 0;
  let duckHeld = false;
  let actions = 0;
  let pointerDown = false;

  function pressJump() {
    jumpBuffer = JUMP_BUFFER_SECONDS;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W') {
      pressJump();
      event.preventDefault();
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      duckHeld = true;
      event.preventDefault();
    } else if (key === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (key === 'p' || key === 'P') {
      actions |= ACTION_PAUSE;
    } else if (key === 'r' || key === 'R') {
      actions |= ACTION_RESTART;
    }
  }

  function onKeyUp(event) {
    const key = event.key;
    if (key === 'ArrowDown' || key === 's' || key === 'S') duckHeld = false;
  }

  function onPointerDown(event) {
    pointerDown = true;
    pressJump();
    event.preventDefault();
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    /** Read this frame's controls and clear the edges. */
    read() {
      const jump = jumpBuffer > 0;
      jumpBuffer = 0;
      const taken = actions;
      actions = 0;
      return { jump, duck: duckHeld || pointerDown, actions: taken };
    },
    /** Age the jump buffer by one step (a buffered press survives a frame). */
    ageBuffer() {
      if (jumpBuffer > 0) jumpBuffer = Math.max(0, jumpBuffer - STEP);
    },
  };
}
