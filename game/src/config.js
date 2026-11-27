// Tuning for Giblet's Great Escape: a farmyard runner in which a turkey
// sprints for the pine forest while a farmer chases behind. All distances
// are pixels on a 1280x720 canvas; the run is 1000 metres to the forest.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 620;

// Fixed simulation step, seconds.
export const STEP = 1 / 60;

// The turkey's feet rest on GROUND_Y; x is fixed on screen and the world
// scrolls past it.
export const PLAYER_X = 240;
export const PLAYER_WIDTH = 64;
export const PLAYER_HEIGHT = 72;
export const PLAYER_DUCK_HEIGHT = 44;
export const GRAVITY = 2600;
export const JUMP_VELOCITY = -1100;

// How far the turkey has to run to escape, in metres (1 metre = 50 px).
export const ESCAPE_METRES = 1000;
export const PX_PER_METRE = 50;

export const START_SPEED = 300;
export const MAX_SPEED = 580;
// Speed grows with distance: +0.28 px/s per metre, capped at MAX_SPEED.
export const SPEED_PER_METRE = 0.28;

export const LIVES = 3;
export const BEST_KEY = 'giblet-escape-best';

// The farmer gap is 0..100. It drains slowly, falls hard on a hit, and
// grows when the turkey dodges cleanly or snacks. At 0 the farmer catches
// the turkey.
export const GAP_START = 100;
export const GAP_DRAIN_PER_SECOND = 1.0;
export const GAP_HIT_LOSS = 22;
export const GAP_MUD_LOSS = 6;
export const GAP_CLEAN_JUMP = 3;
export const GAP_CORN = 2;
export const GAP_FEATHER = 5;
export const GAP_MILESTONE = 4;

// Points: distance pays 2 per metre, corn 50, a golden feather 150,
// and reaching the forest pays a 1000-point escape bonus.
export const SCORE_PER_METRE = 2;
export const SCORE_CORN = 50;
export const SCORE_FEATHER = 150;
export const SCORE_ESCAPE = 1000;

// Spawning: gap in pixels between one hazard and the next, shrinking as
// the run gets faster. The floor stays wide enough that the turkey can
// land one jump and take off for the next, even at full speed.
export const SPAWN_GAP_MIN = 480;
export const SPAWN_GAP_MAX = 700;
export const SPAWN_GAP_SHRINK_PER_METRE = 0.12;
export const SPAWN_GAP_FLOOR = 560;

// A hit costs a life and a short spell of invulnerability.
export const INVULN_SECONDS = 1.2;
// Mud halves the speed while the turkey is in it and for a moment after.
export const MUD_SLOW_SECONDS = 1.0;
export const MUD_SLOW_FACTOR = 0.5;
