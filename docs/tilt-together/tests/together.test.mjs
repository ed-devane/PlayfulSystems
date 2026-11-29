// Run from the repository folder:  node --test docs/tilt-together/tests/*.test.mjs

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { fade } from "../blob.js";
import { ROLES, SETTINGS, isId, randomCode } from "../config.js";
import { createRoom, readTilt } from "../room.js";
import { createBlobState, shapeFrom } from "../shape.js";
import { FILES } from "../start.js";
import { zoneAt } from "../zones.js";

const person = (n) => `person${String(n).padStart(2, "0")}`;
const rest = { hue: 0, across: 0, updown: 0, size: 0, stretch: 0, softness: 0 };

test("reads only complete tilt messages", () => {
  assert.deepEqual(readTilt("abcd2345 -12.5 30"), { id: "abcd2345", roll: -12.5, pitch: 30 });
  for (const bad of ["", "abcd2345 12", "short 1 2", "abcd2345 a 2", "abcd2345 1 2 3"]) {
    assert.equal(readTilt(bad), null, bad);
  }
  assert.ok(isId(randomCode()));
});

test("hands out every job before doubling up", () => {
  const room = createRoom();
  for (let n = 0; n < ROLES.length + 2; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 1000);
  assert.deepEqual(Object.values(room.assignments(1000)), [0, 1, 2, 3, 4, 5, 0, 1]);
});

test("a freed job goes to the next arrival, and people get theirs back", () => {
  const room = createRoom();
  const say = (n, now) => room.hear({ id: person(n), roll: 0, pitch: 0 }, now);
  say(0, 0);
  say(1, 0);
  say(1, 10000); // person 0 has gone quiet
  assert.equal(room.count(10000), 1);
  assert.equal(say(2, 10000), "joined");
  assert.equal(room.assignments(10000)[person(2)], 0);
  assert.equal(say(0, 11000), "joined");
  assert.equal(room.assignments(11000)[person(0)], 0);
});

test("people sharing a job are averaged, and each job uses its own tilt", () => {
  const room = createRoom();
  for (let n = 0; n < 7; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
  room.hear({ id: person(0), roll: 60, pitch: -45 }, 0); // colour: uses roll
  room.hear({ id: person(6), roll: 0, pitch: 0 }, 0);    // also colour
  room.hear({ id: person(2), roll: 60, pitch: -500 }, 0); // up and down: uses pitch
  const values = room.values(0);
  assert.equal(values.hue, 0.5);
  assert.equal(values.updown, -1);
  assert.equal(values.across, 0);
});

test("limits how many can join", () => {
  const room = createRoom();
  for (let n = 0; n < SETTINGS.MAX_PEOPLE; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
  assert.equal(room.hear({ id: "onemore1", roll: 0, pitch: 0 }, 0), null);
});

test("each job changes its own part of the blob", () => {
  const still = shapeFrom(rest, 1);
  const changes = { hue: ["hue"], across: ["x"], updown: ["y"], size: ["size"],
    stretch: ["stretch"], softness: ["softness"] };
  for (const [job, expected] of Object.entries(changes)) {
    const moved = shapeFrom({ ...rest, [job]: 0.5 }, 1);
    assert.deepEqual(Object.keys(still).filter((key) => moved[key] !== still[key]), expected, job);
  }
  assert.ok(shapeFrom(rest, 5).size > still.size);
  assert.equal(shapeFrom(rest, 500).size, shapeFrom(rest, 1000).size);
});

test("the blob settles on its target, and the edge fades to nothing", () => {
  const blob = createBlobState();
  const target = shapeFrom({ hue: 0.5, across: 1, updown: -1, size: 1, stretch: -1, softness: 1 }, 4);
  blob.move(target, 60);
  for (let i = 0; i < 300; i++) blob.move(target, 1 / 60);
  for (const key of Object.keys(target)) assert.ok(Math.abs(blob.state[key] - target[key]) < 0.001, key);
  assert.equal(fade(1, 0.58), 0);
});

test("finds the four sound zones on a 5 by 4 grid", () => {
  assert.equal(zoneAt(0.5, 0.1), "top");
  assert.equal(zoneAt(0.5, 0.9), "bottom");
  for (const y of [0.3, 0.5, 0.7]) {
    assert.equal(zoneAt(0.1, y), "left");
    assert.equal(zoneAt(0.9, y), "right");
  }
  for (const [x, y] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.9], [0.3, 0.1], [0.21, 0.5]]) {
    assert.equal(zoneAt(x, y), null, `${x} ${y}`);
  }
});

test("a playing zone is held at its edge", () => {
  assert.equal(zoneAt(0.205, 0.5, "left"), "left");
  assert.equal(zoneAt(0.22, 0.5, "left"), null);
});

test("the group can steer the blob into every zone", () => {
  const goes = (across, updown) => {
    const { x, y } = shapeFrom({ ...rest, across, updown }, 4);
    return zoneAt(x, y);
  };
  assert.deepEqual([goes(-1, 0), goes(1, 0), goes(0, -1), goes(0, 1), goes(0, 0)],
    ["left", "right", "top", "bottom", null]);
});

test("every script is checked for updates before a page starts", () => {
  const folder = new URL("../", import.meta.url);
  const scripts = fs.readdirSync(folder).filter((name) => name.endsWith(".js") && name !== "start.js");
  assert.deepEqual([...FILES].sort(), scripts.sort());
});
