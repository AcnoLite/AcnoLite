// Deterministic randomness: a banner's seed always gives the same draws, so
// rebuilding changes nothing unless the profile itself changes.

/** A string hashed to 32 bits (FNV-1a). */
function hash(str) {
  let h = 0x811c9dc5;
  for (const c of str) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Draws seeded by a string (mulberry32). */
export function random(seed) {
  let a = hash(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    /** A number in [min, max). */
    between: (min, max) => min + next() * (max - min),
    /** One item of the list. */
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}
