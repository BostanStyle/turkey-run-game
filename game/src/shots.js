// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by
// a simple autopilot (jump the fences, duck the high knives, chase the
// corn), so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { STEP, PLAYER_X, PLAYER_WIDTH, GROUND_Y } from './config.js';
import { KIND_KNIFE_HIGH, KIND_KNIFE_LOW, KIND_MUD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 22;
const CHASE_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** The nearest thing ahead that the turkey has not cleared yet. */
function nearestAhead(state) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < PLAYER_X) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/** The nearest snack ahead, if one is close. */
function nearestSnack(state) {
  let best = null;
  for (const pickup of state.pickups) {
    if (pickup.taken || pickup.x < PLAYER_X) continue;
    if (best === null || pickup.x < best.x) best = pickup;
  }
  return best;
}

/**
 * Steer the turkey. `skill` 1 is a careful pilot; lower skills react later
 * and take the odd hit. Returns { jump, duck } for one step.
 */
export function autopilot(state, skill) {
  const speed = state.speed;
  const obstacle = nearestAhead(state);
  const snack = nearestSnack(state);
  let jump = false;
  let duck = false;

  // The jump is timed, not early: the turkey must still be high enough
  // while the whole obstacle passes under it, so it jumps when the gap
  // ahead is about one short hop out — late enough to stay up, early
  // enough to clear the far edge.
  const jumpAt = 60 + speed * 0.02;
  if (obstacle) {
    const gap = obstacle.x - (PLAYER_X + PLAYER_WIDTH);
    if (obstacle.kind === KIND_KNIFE_HIGH) {
      // High knife: stay low until it has passed.
      if (gap < 340 * skill + 40) duck = true;
    } else if (obstacle.kind === KIND_KNIFE_LOW) {
      if (gap < jumpAt) jump = true;
    } else if (obstacle.kind === KIND_MUD) {
      if (gap < 40 * skill) jump = true;
    } else if (gap < jumpAt) {
      jump = true;
    }
  }

  // Chase a snack overhead when nothing nearer needs dodging.
  if (!jump && !duck && snack && snack.y < GROUND_Y - 90) {
    const snackGap = snack.x - (PLAYER_X + PLAYER_WIDTH);
    if (snackGap > 0 && snackGap < 140 && (!obstacle || obstacle.x - (PLAYER_X + PLAYER_WIDTH) > 300)) {
      jump = true;
    }
  }
  return { jump, duck };
}

/** Play the world forward for `seconds` with the pilot, one step at a time. */
function playFor(world, seconds, skill) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const controls = autopilot(world.state, skill);
    if (world.step(SAMPLE, controls, false)) break;
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene (start, play, chase or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    // Title: the turkey jogs in place, the yard rolls by, no hazards.
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, { jump: false, duck: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playFor(world, PLAY_SECONDS, 1.0);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'chase') {
    // A long run, then the farmer right on the turkey's tail: the chase
    // shot is a play frame with the gap nearly gone.
    playFor(world, CHASE_SECONDS, 1.0);
    if (!world.state.over) {
      world.state.farmerGap = 16;
      playFor(world, 1.5, 1.0);
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // End: play until the turkey escapes. If the pilot is caught on the way,
  // put the forest almost in reach and let it finish the run properly.
  const limit = Math.floor(END_LIMIT_SECONDS / SAMPLE);
  for (let index = 0; index < limit; index += 1) {
    const controls = autopilot(world.state, 1.0);
    world.step(SAMPLE, controls, false);
    if (world.state.over) break;
  }
  if (world.state.over !== 'escaped') {
    world.reset();
    world.state.distancePx = 992 * 50;
    world.state.nextMilestone = 1000;
    for (let index = 0; index < limit; index += 1) {
      const controls = autopilot(world.state, 1.0);
      world.step(SAMPLE, controls, false);
      if (world.state.over) break;
    }
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
