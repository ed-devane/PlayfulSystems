// How tilt becomes colour and position. Change this file to try other mappings.
//
// roll:  degrees, negative is rolled left.
// pitch: degrees, negative is the top edge tipped away from you.

import { SETTINGS } from "./config.js";

// Where a value sits between -range and +range, from 0 to 1.
const across = (value, range) => Math.min(1, Math.max(0, (value + range) / (2 * range)));

// A hue from 0 to 360: far left 0 (red), flat 180 (cyan), far right 360 (red again).
export function hueFromRoll(roll, range = SETTINGS.ROLL_RANGE) {
  return across(roll, range) * 360;
}

// Where the blob heads, x and y from 0 to 1, as if it rolls downhill on the phone.
export function positionFromTilt(roll, pitch, travel = SETTINGS.BLOB_TRAVEL) {
  const place = (share) => 0.5 + (share - 0.5) * travel;
  return {
    x: place(across(roll, SETTINGS.ROLL_RANGE)),
    y: place(across(pitch, SETTINGS.PITCH_RANGE)),
  };
}

export function colourFromHue(hue, lightness = SETTINGS.LIGHTNESS, alpha = 1) {
  return `hsl(${hue.toFixed(1)} ${SETTINGS.SATURATION}% ${lightness}% / ${alpha.toFixed(3)})`;
}

// Moves part of the way from one hue to another, the short way round the wheel.
// So if the phone flips between the two red ends, the colour stays red.
export function glideHue(from, to, fraction) {
  const difference = ((((to - from + 180) % 360) + 360) % 360) - 180;
  return (((from + difference * fraction) % 360) + 360) % 360;
}

// The phone's message is "roll pitch". Returns null if it isn't that.
export function readTilt(text) {
  const [roll, pitch, ...rest] = text.trim().split(" ").map(Number);
  if (!Number.isFinite(roll) || !Number.isFinite(pitch) || rest.length) return null;
  return { roll, pitch };
}
