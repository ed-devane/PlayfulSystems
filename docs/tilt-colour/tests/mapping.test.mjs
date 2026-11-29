// Run from the repository folder:  node --test docs/tilt-colour/tests/mapping.test.mjs

import assert from "node:assert/strict";
import test from "node:test";
import { fade } from "../blob.js";
import { glideHue, hueFromRoll, positionFromTilt, readTilt } from "../mapping.js";
import { createMotion } from "../motion.js";

test("roll sweeps once round the wheel and stops at the ends", () => {
  assert.equal(hueFromRoll(-80, 80), 0);
  assert.equal(hueFromRoll(-40, 80), 90);
  assert.equal(hueFromRoll(0, 80), 180);
  assert.equal(hueFromRoll(40, 80), 270);
  assert.equal(hueFromRoll(80, 80), 360);
  assert.equal(hueFromRoll(-90, 80), 0);
  assert.equal(hueFromRoll(90, 80), 360);
});

test("the colour glides the short way round", () => {
  assert.equal(glideHue(100, 200, 0.5), 150);
  assert.equal(glideHue(350, 360, 1), 0);
  assert.equal(glideHue(360, 0, 0.5), 0); // flipping between the red ends stays red
  assert.equal(glideHue(10, 350, 0.5), 0);
});

test("the blob heads downhill and stays on the screen", () => {
  assert.deepEqual(positionFromTilt(0, 0, 0.8), { x: 0.5, y: 0.5 });
  const rightAndAway = positionFromTilt(500, -500, 0.8);
  assert.ok(Math.abs(rightAndAway.x - 0.9) < 1e-9);
  assert.ok(Math.abs(rightAndAway.y - 0.1) < 1e-9);
});

test("reads only complete tilt messages", () => {
  assert.deepEqual(readTilt("-12.5 30"), { roll: -12.5, pitch: 30 });
  for (const bad of ["", "12", "a b", "1 2 3"]) assert.equal(readTilt(bad), null, bad);
});

test("the edge fades smoothly to nothing", () => {
  assert.equal(fade(0, 0.36), 1);
  assert.equal(fade(1, 0.36), 0);
  for (let d = 0.05; d <= 1; d += 0.05) assert.ok(fade(d, 0.36) < fade(d - 0.05, 0.36));
});

test("the blob settles on its target, even after a long pause", () => {
  const motion = createMotion();
  const target = { x: 0.8, y: 0.2 };
  motion.move(target, 60);
  assert.ok(motion.state.x > 0 && motion.state.x < 1);
  for (let i = 0; i < 300; i++) motion.move(target, 1 / 60);
  assert.ok(Math.abs(motion.state.x - 0.8) < 0.001);
  assert.ok(Math.abs(motion.state.y - 0.2) < 0.001);
});
