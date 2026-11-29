// How tilt becomes colour. Change this file to try other mappings.

import { SETTINGS } from "./config.js";

// roll: degrees, negative is rolled left. Returns a hue from 0 to 360:
// far left 0 (red), flat 180 (cyan), far right 360 (red again).
export function hueFromRoll(roll, range = SETTINGS.ROLL_RANGE) {
  const across = Math.min(1, Math.max(0, (roll + range) / (2 * range)));
  return across * 360;
}

export function colourFromHue(hue) {
  return `hsl(${hue.toFixed(1)} ${SETTINGS.SATURATION}% ${SETTINGS.LIGHTNESS}%)`;
}

// Moves part of the way from one hue to another, the short way round the wheel.
// So if the phone flips between the two red ends, the screen stays red.
export function glideHue(from, to, fraction) {
  const difference = ((((to - from + 180) % 360) + 360) % 360) - 180;
  return (((from + difference * fraction) % 360) + 360) % 360;
}
