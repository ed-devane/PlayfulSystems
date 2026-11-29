// Draws the blob: a ball of colour that fades out with a Gaussian curve, so it
// has no edge, with an off-centre highlight to make it look round.

import { SETTINGS } from "./config.js";

const STOPS = 24; // points along the fade: enough that no rings show

// 1 at the centre, falling along a bell curve to exactly 0 at the rim.
export function fade(distance, softness) {
  const bell = (d) => Math.exp(-(d * d) / (2 * softness * softness));
  return Math.max(0, (bell(distance) - bell(1)) / (1 - bell(1)));
}

const colour = (hue, lightness, alpha) =>
  `hsl(${hue.toFixed(1)} 100% ${lightness.toFixed(1)}% / ${alpha.toFixed(3)})`;

function glow(context, x, y, radius, colourAt) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  for (let i = 0; i <= STOPS; i++) gradient.addColorStop(i / STOPS, colourAt(i / STOPS));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function drawBlob(canvas, { x, y, hue, size, stretch, softness }) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, width, height);
  const radius = size * Math.min(width, height);

  context.save();
  context.translate(x * width, y * height);
  context.scale(stretch, 1 / stretch);

  // The body: brighter in the middle, deeper towards the rim.
  glow(context, 0, 0, radius, (d) =>
    colour(hue, SETTINGS.LIGHTNESS * (1 - 0.45 * d), fade(d, softness)));

  // The highlight faces a lamp at the top middle of the screen.
  const shineX = (0.5 - x) * radius * 0.45 - radius * 0.08;
  const shineY = -(0.12 + y * 0.18) * radius;
  glow(context, shineX, shineY, radius * 0.5, (d) =>
    colour(hue, 85, SETTINGS.SHINE * fade(d, softness * 0.95)));

  context.restore();
}
