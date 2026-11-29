// Draws the blob: a ball of colour that fades out with a Gaussian curve, so it
// has no edge, with an off-centre highlight to make it look round.

import { SETTINGS } from "./config.js";
import { colourFromHue } from "./mapping.js";

const STOPS = 24; // points along the fade: enough that no rings show

// 1 at the centre, falling along a bell curve to exactly 0 at the rim.
export function fade(distance, softness) {
  const bell = (d) => Math.exp(-(d * d) / (2 * softness * softness));
  return Math.max(0, (bell(distance) - bell(1)) / (1 - bell(1)));
}

function glow(context, x, y, radius, colourAt) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  for (let i = 0; i <= STOPS; i++) gradient.addColorStop(i / STOPS, colourAt(i / STOPS));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function drawBlob(canvas, { x, y, vx, vy }, hue) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, width, height);

  const radius = SETTINGS.BLOB_SIZE * Math.min(width, height);
  const speed = Math.hypot(vx * width, vy * height) / Math.min(width, height);
  const stretch = 1 + Math.min(SETTINGS.MAX_STRETCH, speed * SETTINGS.STRETCH);
  const heading = Math.atan2(vy * height, vx * width);

  context.save();
  context.translate(x * width, y * height);
  // Longer along the way it is travelling, thinner across it.
  context.rotate(heading);
  context.scale(stretch, 1 / Math.sqrt(stretch));
  context.rotate(-heading);

  // The body: brighter in the middle, deeper towards the rim.
  glow(context, 0, 0, radius, (d) =>
    colourFromHue(hue, SETTINGS.LIGHTNESS * (1 - 0.45 * d), fade(d, SETTINGS.BLOB_SOFTNESS)));

  // The highlight faces a lamp at the top middle of the screen, so it slides
  // across the surface as the blob moves.
  const shineX = (0.5 - x) * radius * 0.45 - radius * 0.08;
  const shineY = -(0.12 + y * 0.18) * radius;
  glow(context, shineX, shineY, radius * 0.5, (d) =>
    colourFromHue(hue, 85, SETTINGS.SHINE * fade(d, 0.34)));

  context.restore();
}
