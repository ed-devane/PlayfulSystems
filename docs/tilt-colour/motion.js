// How the blob moves: pulled towards its target on a spring, so it eases,
// overshoots a little, and stretches when it travels fast.

import { SETTINGS } from "./config.js";

const STEP = 1 / 120; // seconds: small steps keep the spring steady

export function createMotion() {
  // Positions are shares of the screen, 0 to 1.
  const state = { x: 0.5, y: 0.5, vx: 0, vy: 0 };

  return {
    state,
    move(target, seconds) {
      // A long gap (a hidden window) must not fling the blob off the screen.
      let left = Math.min(seconds, 0.1);
      while (left > 0) {
        const step = Math.min(STEP, left);
        state.vx += (SETTINGS.SPRING * (target.x - state.x) - SETTINGS.DAMPING * state.vx) * step;
        state.vy += (SETTINGS.SPRING * (target.y - state.y) - SETTINGS.DAMPING * state.vy) * step;
        state.x += state.vx * step;
        state.y += state.vy * step;
        left -= step;
      }
    },
  };
}
