// A tiny seeded random generator (mulberry32) so a screenshot scene or a
// replayed fight always plays out the same way from the same seed.
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from a generator made by createRandom. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of `items` using a generator made by createRandom. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
