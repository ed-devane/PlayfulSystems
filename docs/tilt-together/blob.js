// Draws the blob: a ball of colour that fades out with a Gaussian curve, so it
// has no edge, with an off-centre highlight to make it look round. The flute pulls
// the blur in until the shape underneath has a clear edge, makes it grow, and
// sends rings of colour out from the middle that trace how the sound has changed.

import { LOUDNESS, RINGS, SETTINGS } from "./config.js";

const STOPS = 24;      // points along a fade: enough that no rings show
const RING_STOPS = 72; // more for the body, so quick changes in colour show

// 1 at the centre, falling along a bell curve to exactly 0 at the rim.
export function fade(distance, softness) {
  const bell = (d) => Math.exp(-(d * d) / (2 * softness * softness));
  return Math.max(0, (bell(distance) - bell(1)) / (1 - bell(1)));
}

// Half the width of the edge: wide when blurred, a thin line when fully sharp.
const edgeWidth = (sharpness) => Math.max(0.006, (1 - LOUDNESS.EDGE) * (1 - sharpness) ** 2);

// How solid the body is at a distance from the centre. sharpness: 0 is the plain
// Gaussian blur, 1 is a solid shape with a crisp edge.
export function body(distance, softness, sharpness) {
  const width = edgeWidth(sharpness);
  const across = Math.max(0, Math.min(1, (distance - LOUDNESS.EDGE + width) / (2 * width)));
  const solid = 1 - across * across * (3 - 2 * across);
  return (1 - sharpness) * fade(distance, softness) + sharpness * solid;
}

// The body's colour at a distance from the centre. The middle shows the sound as
// it is now; further out shows it a moment ago. In silence it is simply the hue
// the phones have chosen, deeper towards the rim.
export function tint(distance, hue, trail) {
  const delay = Math.min(1, distance / LOUDNESS.EDGE) * RINGS.TRAIL_S;
  const { value, change } = trail ? trail.at(delay) : { value: 0, change: 0 };
  const turned = hue + RINGS.HUE_SPREAD * value * distance + RINGS.HUE_RIPPLE * change;
  const light = SETTINGS.LIGHTNESS * (1 - 0.45 * distance) + RINGS.LIGHT_SWING * change;
  return {
    hue: ((turned % 360) + 360) % 360,
    lightness: Math.max(8, Math.min(85, light)),
  };
}

const colour = (hue, lightness, alpha) =>
  `hsl(${hue.toFixed(1)} 100% ${lightness.toFixed(1)}% / ${alpha.toFixed(3)})`;

function glow(context, x, y, radius, distances, colourAt) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  for (const d of distances) gradient.addColorStop(d, colourAt(d));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const evenly = (count) => Array.from({ length: count + 1 }, (_, i) => i / count);

// loudness: the flute's, 0 to 1. trail: how it has changed lately.
export function drawBlob(canvas, { x, y, hue, size, stretch, softness }, loudness = 0, trail = null) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  const radius = size * (1 + LOUDNESS.SIZE_BOOST * loudness) * Math.min(width, height);

  context.save();
  context.globalCompositeOperation = "screen"; // colours mix where blobs cross
  context.translate(x * width, y * height);
  context.scale(stretch, 1 / stretch);

  // The body, with extra points around the edge so it can be drawn crisply.
  const edge = edgeWidth(loudness);
  const aroundEdge = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].map((part) => LOUDNESS.EDGE + part * edge);
  glow(context, 0, 0, radius, [...evenly(RING_STOPS), ...aroundEdge].sort((a, b) => a - b), (d) => {
    const at = tint(d, hue, trail);
    return colour(at.hue, at.lightness, body(d, softness, loudness));
  });

  // The highlight faces a lamp at the top middle of the screen.
  context.globalCompositeOperation = "source-over";
  const shineX = (0.5 - x) * radius * 0.45 - radius * 0.08;
  const shineY = -(0.12 + y * 0.18) * radius;
  glow(context, shineX, shineY, radius * 0.5, evenly(STOPS), (d) =>
    colour(hue, 85, SETTINGS.SHINE * fade(d, softness * 0.95)));

  context.restore();
}
