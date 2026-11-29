// Turns the jobs' values into the blob's shape, and moves it smoothly.
// Change this file to change what each job does.

import { LOUDNESS, RINGS, SETTINGS } from "./config.js";

const STEP = 1 / 120; // seconds: small steps keep the spring steady
const swing = (value, amount) => 2 ** (value * amount);

// values: { hue, across, updown, size, stretch }, each -1 to 1. home: where it
// rests across the screen; wherever that is, "across" can still reach both sides.
export function shapeFrom(values, people, { home = 0.5, hueOffset = 0, size = SETTINGS.SIZE } = {}) {
  const growth = 1 + Math.min(SETTINGS.MAX_GROWTH,
    SETTINGS.GROWTH_PER_PERSON * Math.max(0, people - 1));
  const end = 0.5 + (Math.sign(values.across) * SETTINGS.TRAVEL) / 2;
  return {
    hue: ((values.hue + 1) * 180 + hueOffset) % 360,
    x: home + Math.abs(values.across) * (end - home),
    y: 0.5 + (values.updown * SETTINGS.TRAVEL) / 2,
    size: size * growth * swing(values.size, SETTINGS.SIZE_SWING),
    stretch: swing(values.stretch, SETTINGS.STRETCH_SWING), // above 1 is wide, below is tall
    softness: SETTINGS.SOFTNESS,
  };
}

// Follows the flute's loudness. Give it the level (0 to 1) and the time since the
// last call; it returns a loudness from 0 (quiet) to 1 (loud).
export function createEnvelope() {
  let loudness = 0;
  return (level, seconds) => {
    const decibels = 20 * Math.log10(level || 1e-6);
    const target = Math.max(0, Math.min(1,
      (decibels - LOUDNESS.QUIET_DB) / (LOUDNESS.LOUD_DB - LOUDNESS.QUIET_DB)));
    const glide = target > loudness ? LOUDNESS.RISE_MS : LOUDNESS.FALL_MS;
    loudness += (target - loudness) * (1 - Math.exp(-(Math.min(seconds, 0.1) * 1000) / glide));
    return loudness;
  };
}

// Remembers the last moments of the loudness, so they can be drawn as rings.
// "change" is how far it was above or below its recent average.
export function createTrail() {
  let moments = []; // newest first: { age, value, change }
  let average = 0;
  return {
    add(value, seconds) {
      const time = Math.min(seconds, 0.1);
      average += (value - average) * (1 - Math.exp(-(time * 1000) / RINGS.AVERAGE_MS));
      for (const moment of moments) moment.age += time;
      moments = moments.filter((moment) => moment.age <= RINGS.TRAIL_S + 0.2);
      moments.unshift({ age: 0, value, change: value - average });
    },
    // What was heard this many seconds ago.
    at(delay) {
      const i = moments.findIndex((moment) => moment.age >= delay);
      if (i < 0) return { value: 0, change: 0 };
      if (i === 0) return moments[0];
      const newer = moments[i - 1], older = moments[i];
      const part = (delay - newer.age) / (older.age - newer.age);
      return {
        value: newer.value + (older.value - newer.value) * part,
        change: newer.change + (older.change - newer.change) * part,
      };
    },
  };
}

export function createBlobState() {
  const state = { ...shapeFrom({ hue: 0, across: 0, updown: 0, size: 0, stretch: 0 }, 1),
    vx: 0, vy: 0 };

  return {
    state,
    move(target, seconds) {
      // A long gap (a hidden window) must not fling the blob off the screen.
      const time = Math.min(seconds, 0.1);
      for (let left = time; left > 0; left -= STEP) {
        const step = Math.min(STEP, left);
        for (const [place, speed] of [["x", "vx"], ["y", "vy"]]) {
          state[speed] += (SETTINGS.SPRING * (target[place] - state[place])
            - SETTINGS.DAMPING * state[speed]) * step;
          state[place] += state[speed] * step;
        }
      }
      const part = 1 - Math.exp(-(time * 1000) / SETTINGS.GLIDE_MS);
      // Colour takes the short way round the wheel, so the two red ends meet.
      const turn = ((((target.hue - state.hue + 180) % 360) + 360) % 360) - 180;
      state.hue = (((state.hue + turn * part) % 360) + 360) % 360;
      for (const name of ["size", "stretch", "softness"]) state[name] += (target[name] - state[name]) * part;
    },
  };
}
