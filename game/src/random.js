// A small seeded random generator (mulberry32) so a run from one seed is
// always the same run: the same hazards, the same corn, the same frame.
// Screenshots stage a scene from a seed, so the frame never wobbles.
/**
 * Build a generator that returns a float in [0, 1) from the given seed.
 * @param {number} seed any integer; the same seed always gives the same stream.
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick an integer in [min, max] from a generator.
 */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/**
 * Pick a float in [min, max) from a generator.
 */
export function floatBetween(random, min, max) {
  return min + random() * (max - min);
}
