// The run itself: a turkey sprints right across the farmyard for the pine
// forest 1000 metres away while Farmer Bram chases behind. Hazards scroll
// in from the right; the turkey jumps, ducks or ploughs through them, and
// every clean dodge or snack widens the gap to the farmer behind.
import {
  CANVAS_WIDTH, GROUND_Y, STEP, PLAYER_X, PLAYER_WIDTH, PLAYER_HEIGHT,
  PLAYER_DUCK_HEIGHT, GRAVITY, JUMP_VELOCITY, ESCAPE_METRES, PX_PER_METRE,
  START_SPEED, MAX_SPEED, SPEED_PER_METRE, LIVES, GAP_START,
  GAP_DRAIN_PER_SECOND, GAP_HIT_LOSS, GAP_MUD_LOSS, GAP_CLEAN_JUMP,
  GAP_CORN, GAP_FEATHER, GAP_MILESTONE, SCORE_PER_METRE, SCORE_CORN,
  SCORE_FEATHER, SCORE_ESCAPE, SPAWN_GAP_MIN, SPAWN_GAP_MAX,
  SPAWN_GAP_SHRINK_PER_METRE, SPAWN_GAP_FLOOR, INVULN_SECONDS,
  MUD_SLOW_SECONDS, MUD_SLOW_FACTOR,
} from './config.js';
import { intBetween, floatBetween } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_HIGH = 'knifeHigh';
export const KIND_KNIFE_LOW = 'knifeLow';
export const KIND_MUD = 'mud';

export const PICKUP_CORN = 'corn';
export const PICKUP_FEATHER = 'feather';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_MILESTONE = 16;

/** Size and rest height of each hazard kind, in pixels. */
const HAZARD_SHAPE = {
  [KIND_FENCE]: { width: 30, height: 78, top: GROUND_Y - 78 },
  [KIND_BALE]: { width: 78, height: 78, top: GROUND_Y - 78 },
  [KIND_PUMPKIN]: { width: 60, height: 60, top: GROUND_Y - 60 },
  [KIND_OVEN]: { width: 100, height: 88, top: GROUND_Y - 88 },
  [KIND_KNIFE_HIGH]: { width: 90, height: 18, top: GROUND_Y - 132 },
  [KIND_KNIFE_LOW]: { width: 90, height: 18, top: GROUND_Y - 28 },
  [KIND_MUD]: { width: 150, height: 14, top: GROUND_Y - 14 },
};

/** Hazards the turkey must jump; the knives are the duck-or-jump pair. */
const JUMPABLE = new Set([KIND_FENCE, KIND_BALE, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE_LOW]);

/** What can appear at each stretch of the run: ovens and knives join in later. */
function hazardTable(metres) {
  const table = [
    [KIND_FENCE, 26], [KIND_BALE, 20], [KIND_PUMPKIN, 16], [KIND_MUD, 12],
  ];
  if (metres > 120) table.push([KIND_KNIFE_HIGH, 10], [KIND_KNIFE_LOW, 8]);
  if (metres > 250) table.push([KIND_OVEN, 8]);
  return table;
}

function pickWeighted(random, table) {
  let total = 0;
  for (const [, weight] of table) total += weight;
  let roll = random() * total;
  for (const [kind, weight] of table) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return table[0][0];
}

/**
 * Build the world. `random` is a seeded generator, so one seed always
 * plays the same run.
 */
export function createWorld(random) {
  const state = {
    distancePx: 0,
    speed: START_SPEED,
    player: { feetY: GROUND_Y, vy: 0, ducking: false, onGround: true },
    obstacles: [],
    pickups: [],
    particles: [],
    farmerGap: GAP_START,
    lives: LIVES,
    score: 0,
    corn: 0,
    feathers: 0,
    elapsed: 0,
    invuln: 0,
    slowTimer: 0,
    over: null,
    cause: null,
    lastPickup: null,
    nextMilestone: 100,
    runPhase: 0,
  };
  let spawnIn = 500;

  function reset() {
    state.distancePx = 0;
    state.speed = START_SPEED;
    state.player.feetY = GROUND_Y;
    state.player.vy = 0;
    state.player.ducking = false;
    state.player.onGround = true;
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.farmerGap = GAP_START;
    state.lives = LIVES;
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.elapsed = 0;
    state.invuln = 0;
    state.slowTimer = 0;
    state.over = null;
    state.cause = null;
    state.lastPickup = null;
    state.nextMilestone = 100;
    state.runPhase = 0;
    spawnIn = 500;
  }

  function metres() {
    return state.distancePx / PX_PER_METRE;
  }

  function addDust(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + floatBetween(random, -8, 8),
        y: y + floatBetween(random, -6, 2),
        vx: floatBetween(random, -90, -20),
        vy: floatBetween(random, -70, -10),
        life: floatBetween(random, 0.3, 0.7),
        maxLife: 0.7,
        size: floatBetween(random, 3, 7),
        color,
      });
    }
  }

  function addBurst(x, y, color) {
    for (let i = 0; i < 10; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = floatBetween(random, 60, 220);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: floatBetween(random, 0.3, 0.6),
        maxLife: 0.6,
        size: floatBetween(random, 3, 6),
        color,
      });
    }
  }

  function spawnPickup(x, y, kind) {
    state.pickups.push({
      kind,
      x, y,
      width: 34,
      height: kind === PICKUP_FEATHER ? 40 : 44,
      taken: false,
      bob: random() * Math.PI * 2,
    });
  }

  function spawnHazard() {
    const m = metres();
    const kind = pickWeighted(random, hazardTable(m));
    const shape = HAZARD_SHAPE[kind];
    const x = CANVAS_WIDTH + 40;
    state.obstacles.push({
      kind,
      x,
      y: shape.top,
      width: shape.width,
      height: shape.height,
      passed: false,
      hit: false,
      mudApplied: false,
      spin: 0,
    });
    // A fence or a hay bale sometimes carries a snack above it, worth the jump.
    if ((kind === KIND_FENCE || kind === KIND_BALE) && random() < 0.5) {
      spawnPickup(x + shape.width / 2 - 17, GROUND_Y - 170, PICKUP_CORN);
    }
    // A lone corn cob or, rarely, a golden feather drifts in on its own.
    if (random() < 0.22) {
      const feather = random() < 0.18;
      spawnPickup(
        x + floatBetween(random, 120, 260),
        feather ? GROUND_Y - 210 : GROUND_Y - 120,
        feather ? PICKUP_FEATHER : PICKUP_CORN,
      );
    }
  }

  function playerBox() {
    const height = state.player.ducking ? PLAYER_DUCK_HEIGHT : PLAYER_HEIGHT;
    return {
      x: PLAYER_X,
      y: state.player.feetY - height,
      width: PLAYER_WIDTH,
      height,
    };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x &&
      a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /**
   * Advance the world one fixed step. `controls` carries { jump, duck }:
   * jump is an edge (true only on the frame the key went down), duck is held.
   * With `attract` true the turkey jogs in place with no hazards, for the
   * title screen. Returns an event bitmask.
   */
  function step(dt, controls, attract) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    state.runPhase += dt;

    if (attract) {
      state.speed = 140;
      state.distancePx += state.speed * dt;
      if (Math.floor(state.elapsed * 2) !== Math.floor((state.elapsed - dt) * 2)) {
        addDust(PLAYER_X + 10, GROUND_Y, 1, '#c9a06a');
      }
      return 0;
    }

    const m = metres();
    const targetSpeed = Math.min(MAX_SPEED, START_SPEED + m * SPEED_PER_METRE);
    state.speed = state.slowTimer > 0 ? targetSpeed * MUD_SLOW_FACTOR : targetSpeed;
    state.distancePx += state.speed * dt;
    state.score = Math.floor(m * SCORE_PER_METRE) + state.corn * SCORE_CORN + state.feathers * SCORE_FEATHER;

    // The farmer never stops: the gap drains, and milestones buy it back.
    state.farmerGap -= GAP_DRAIN_PER_SECOND * dt;
    while (m >= state.nextMilestone) {
      state.farmerGap = Math.min(100, state.farmerGap + GAP_MILESTONE);
      state.nextMilestone += 100;
      events |= EVENT_MILESTONE;
    }

    // Spawn the next hazard or snack.
    spawnIn -= state.speed * dt;
    if (spawnIn <= 0) {
      if (random() < 0.72) spawnHazard();
      else {
        const feather = random() < 0.15;
        spawnPickup(
          CANVAS_WIDTH + 40,
          feather ? GROUND_Y - 210 : GROUND_Y - 120,
          feather ? PICKUP_FEATHER : PICKUP_CORN,
        );
      }
      const gap = Math.max(
        SPAWN_GAP_FLOOR,
        floatBetween(random, SPAWN_GAP_MIN, SPAWN_GAP_MAX) - m * SPAWN_GAP_SHRINK_PER_METRE,
      );
      spawnIn = gap;
    }

    // Move everything left with the scrolling world.
    for (const obstacle of state.obstacles) {
      obstacle.x -= state.speed * dt;
      if (obstacle.kind === KIND_PUMPKIN) obstacle.spin += (state.speed * dt) / 30;
    }
    for (const pickup of state.pickups) pickup.x -= state.speed * dt;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
    state.pickups = state.pickups.filter((p) => !p.taken && p.x + p.width > -80);

    // The turkey's own physics.
    const player = state.player;
    if (controls.jump && player.onGround) {
      player.vy = JUMP_VELOCITY;
      player.onGround = false;
      addDust(PLAYER_X + 20, GROUND_Y, 3, '#c9a06a');
    }
    player.vy += GRAVITY * dt;
    player.feetY += player.vy * dt;
    if (player.feetY >= GROUND_Y) {
      if (!player.onGround && player.vy > 500) addDust(PLAYER_X + 20, GROUND_Y, 4, '#c9a06a');
      player.feetY = GROUND_Y;
      player.vy = 0;
      player.onGround = true;
    }
    player.ducking = controls.duck && player.onGround;

    // Running kicks up dust every few steps.
    if (player.onGround && Math.floor(state.elapsed * 8) !== Math.floor((state.elapsed - dt) * 8)) {
      addDust(PLAYER_X + 8, GROUND_Y, 1, '#c9a06a');
    }

    const box = playerBox();
    for (const obstacle of state.obstacles) {
      const obstacleBox = { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height };
      if (obstacle.kind === KIND_MUD) {
        if (!obstacle.mudApplied && player.onGround && overlaps(box, obstacleBox)) {
          obstacle.mudApplied = true;
          state.slowTimer = MUD_SLOW_SECONDS;
          state.farmerGap -= GAP_MUD_LOSS;
          addBurst(PLAYER_X + 30, GROUND_Y - 6, '#7a5a34');
        }
        continue;
      }
      // Clean dodge: cleared while airborne (or ducked under a high knife).
      if (!obstacle.passed && obstacle.x + obstacle.width < PLAYER_X) {
        obstacle.passed = true;
        const clean = JUMPABLE.has(obstacle.kind)
          ? player.feetY < GROUND_Y - 12
          : obstacle.kind === KIND_KNIFE_HIGH && player.ducking;
        if (clean) state.farmerGap = Math.min(100, state.farmerGap + GAP_CLEAN_JUMP);
        continue;
      }
      if (!obstacle.hit && state.invuln <= 0 && overlaps(box, obstacleBox)) {
        obstacle.hit = true;
        state.lives -= 1;
        state.farmerGap -= GAP_HIT_LOSS;
        state.invuln = INVULN_SECONDS;
        state.slowTimer = Math.max(state.slowTimer, 0.5);
        addBurst(PLAYER_X + 32, player.feetY - 36, '#d23c2e');
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = 'caught';
          state.cause = 'lives';
          events |= EVENT_CAUGHT;
          return events;
        }
      }
    }

    for (const pickup of state.pickups) {
      if (!pickup.taken && overlaps(box, { x: pickup.x, y: pickup.y, width: pickup.width, height: pickup.height })) {
        pickup.taken = true;
        state.lastPickup = pickup.kind;
        if (pickup.kind === PICKUP_CORN) {
          state.corn += 1;
          state.farmerGap = Math.min(100, state.farmerGap + GAP_CORN);
        } else {
          state.feathers += 1;
          state.farmerGap = Math.min(100, state.farmerGap + GAP_FEATHER);
        }
        addBurst(pickup.x + 17, pickup.y + 20, pickup.kind === PICKUP_FEATHER ? '#ffd23c' : '#f2c14e');
        events |= EVENT_PICKUP;
      }
    }

    // Particles drift and fade.
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 300 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    if (state.invuln > 0) state.invuln -= dt;
    if (state.slowTimer > 0) state.slowTimer -= dt;

    if (state.farmerGap <= 0) {
      state.farmerGap = 0;
      state.over = 'caught';
      state.cause = 'farmer';
      events |= EVENT_CAUGHT;
      return events;
    }
    if (m >= ESCAPE_METRES) {
      state.score += SCORE_ESCAPE;
      state.over = 'escaped';
      state.cause = 'forest';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, metres };
}
