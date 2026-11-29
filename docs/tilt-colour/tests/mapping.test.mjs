// Run from the repository folder:  node --test docs/tilt-colour/tests/mapping.test.mjs

import assert from "node:assert/strict";
import test from "node:test";
import { glideHue, hueFromRoll } from "../mapping.js";

test("roll sweeps once round the wheel and stops at the ends", () => {
  assert.equal(hueFromRoll(-80, 80), 0);
  assert.equal(hueFromRoll(-40, 80), 90);
  assert.equal(hueFromRoll(0, 80), 180);
  assert.equal(hueFromRoll(40, 80), 270);
  assert.equal(hueFromRoll(80, 80), 360);
  assert.equal(hueFromRoll(-90, 80), 0);
  assert.equal(hueFromRoll(90, 80), 360);
});

test("the screen glides the short way round", () => {
  assert.equal(glideHue(100, 200, 0.5), 150);
  assert.equal(glideHue(350, 360, 1), 0);
  assert.equal(glideHue(360, 0, 0.5), 0); // flipping between the red ends stays red
  assert.equal(glideHue(10, 350, 0.5), 0);
});
