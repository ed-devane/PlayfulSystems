// Draws the blob: a ball of colour that fades out with a Gaussian curve, so it
// has no edge, with an off-centre highlight to make it look round. "Sharpness"
// pulls the blur in until the shape underneath has a clear edge.

import { SETTINGS, SHARPEN } from "./config.js";

const STOPS = 24; // points along the fade: enough that no rings show

// 1 at the centre, falling along a bell curve to exactly 0 at the rim.
export function fade(distance, softness) {
  const bell = (d) => Math.exp(-(d * d) / (2 * softness * softness));
  return Math.max(0, (bell(distance) - bell(1)) / (1 - bell(1)));
}

// Half the width of the edge: wide when blurred, a thin line when fully sharp.
const edgeWidth = (sharpness) => Math.max(0.006, (1 - SHARPEN.EDGE) * (1 - sharpness) ** 2);

// How solid the body is at a distance from the centre. sharpness: 0 is the plain
// Gaussian blur, 1 is a solid shape with a crisp edge.
export function body(distance, softness, sharpness) {
  const width = edgeWidth(sharpness);
  const across = Math.max(0, Math.min(1, (distance - SHARPEN.EDGE + width) / (2 * width)));
  const solid = 1 - across * across * (3 - 2 * across);
  return (1 - sharpness) * fade(distance, softness) + sharpness * solid;
}

const colour = (hue, lightness, alpha) =>
  `hsl(${hue.toFixed(1)} 100% ${lightness.toFixed(1)}% / ${alpha.toFixed(3)})`;

// extra: more points to draw accurately, for a sharp edge.
function glow(context, x, y, radius, colourAt, extra = []) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  const even = Array.from({ length: STOPS + 1 }, (_, i) => i / STOPS);
  for (const d of [...even, ...extra].sort((a, b) => a - b)) gradient.addColorStop(d, colourAt(d));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function drawBlob(canvas, { x, y, hue, size, stretch, softness }, sharpness = 0) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, width, height);
  const radius = size * Math.min(width, height);

  context.save();
  context.translate(x * width, y * height);
  context.scale(stretch, 1 / stretch);

  // The body: brighter in the middle, deeper towards the rim.
  const edge = edgeWidth(sharpness);
  const aroundEdge = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].map((part) => SHARPEN.EDGE + part * edge);
  glow(context, 0, 0, radius, (d) =>
    colour(hue, SETTINGS.LIGHTNESS * (1 - 0.45 * d), body(d, softness, sharpness)), aroundEdge);

  // The highlight faces a lamp at the top middle of the screen.
  const shineX = (0.5 - x) * radius * 0.45 - radius * 0.08;
  const shineY = -(0.12 + y * 0.18) * radius;
  glow(context, shineX, shineY, radius * 0.5, (d) =>
    colour(hue, 85, SETTINGS.SHINE * fade(d, softness * 0.95)));

  context.restore();
}
