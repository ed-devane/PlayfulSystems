// Two blobs that join when they overlap, and split apart again on a held note.

import { LOUDNESS, PAIR } from "./config.js";
import { createBlobState } from "./shape.js";

const limit = (value) => Math.min(0.92, Math.max(0.08, value));

// Watches for one note held long enough. Give it the note (or null), the loudness
// and the time since the last call. It says true once for each such note.
export function createHeldNote() {
  let note = null;
  let length = 0;
  let gap = 0;     // how long the note has been missing
  let used = false;
  return (midi, loudness, seconds) => {
    const heard = loudness >= PAIR.SPLIT_LOUDNESS ? midi : null;
    if (note !== null && heard === note) {
      length += gap + seconds;
      gap = 0;
    } else if (note !== null && gap + seconds <= PAIR.NOTE_GAP_S) {
      gap += seconds; // a brief wobble doesn't end the note
      return false;
    } else {
      note = heard;
      length = gap = 0;
      used = false;
    }
    if (used || note === null || length < PAIR.SPLIT_NOTE_S) return false;
    used = true;
    return true;
  };
}

// Whether two blobs are well over each other on a screen of this size.
export function overlapping(a, b, width, height) {
  const radius = (blob) => blob.size * Math.min(width, height) * LOUDNESS.EDGE;
  const across = radius(a) * a.stretch + radius(b) * b.stretch;
  const down = radius(a) / a.stretch + radius(b) / b.stretch;
  return Math.hypot((a.x - b.x) * width / across, (a.y - b.y) * height / down) < PAIR.REACH;
}

// Halfway between two blobs, taking the short way round the colour wheel.
function between(a, b) {
  const middle = Object.fromEntries(
    ["x", "y", "size", "stretch", "softness"].map((key) => [key, (a[key] + b[key]) / 2]));
  const turn = ((((b.hue - a.hue + 180) % 360) + 360) % 360) - 180;
  return { ...middle, hue: (a.hue + turn / 2 + 360) % 360, vx: 0, vy: 0 };
}

export function createDuo() {
  const pair = PAIR.HOMES.map((home) => {
    const blob = createBlobState();
    Object.assign(blob.state, { x: home, size: PAIR.SIZE });
    return blob;
  });
  const whole = createBlobState();
  let joined = false;
  let overlapFor = 0;
  let sinceSplit = Infinity;

  return {
    joined: () => joined,
    // targets: { pair: [target, target], whole: target }. split: true to come apart.
    // screen: { width, height }. Returns the blobs to draw.
    move(targets, split, seconds, screen) {
      const time = Math.min(seconds, 0.1);
      if (joined && split) {
        for (const blob of pair) Object.assign(blob.state, whole.state, { vx: 0, vy: 0 });
        joined = false;
        sinceSplit = overlapFor = 0;
      }
      if (!joined) {
        sinceSplit += time;
        // Just after a split they are pushed apart, easing off as the players take over.
        const push = PAIR.PUSH * Math.max(0, 1 - sinceSplit / PAIR.SETTLE_S);
        pair.forEach((blob, i) => {
          const target = targets.pair[i];
          const x = push ? limit(target.x + (i === 0 ? -push : push)) : target.x;
          blob.move({ ...target, x }, time);
        });
        const touching = sinceSplit >= PAIR.SETTLE_S
          && overlapping(pair[0].state, pair[1].state, screen.width, screen.height);
        overlapFor = touching ? overlapFor + time : 0;
        if (overlapFor >= PAIR.MERGE_S) {
          Object.assign(whole.state, between(pair[0].state, pair[1].state));
          joined = true;
          overlapFor = 0;
        }
      }
      if (joined) whole.move(targets.whole, time);
      return joined ? [whole.state] : pair.map((blob) => blob.state);
    },
  };
}
