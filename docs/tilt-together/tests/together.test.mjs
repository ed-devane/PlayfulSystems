// Run from the repository folder:  node --test docs/tilt-together/tests/*.test.mjs

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { body, fade, tint } from "../blob.js";
import { JOBS, LOUDNESS, MIC, PAIR, PHRASE, RINGS, ROLES, SETTINGS, THREAD, ZONES, isId, randomCode } from "../config.js";
import { createDuo, createHeldNote, overlapping } from "../duo.js";
import { tidyPhrase } from "../phrase.js";
import { createNoteTracker, detectPitch, noteName } from "../pitch.js";
import { createRoom, readTilt } from "../room.js";
import { createBlobState, createEnvelope, createTrail, shapeFrom } from "../shape.js";
import { FILES } from "../start.js";
import { createThreadNotes, noteEdges, readFall } from "../thread.js";
import { zoneAt } from "../zones.js";

const person = (n) => `person${String(n).padStart(2, "0")}`;
const rest = { hue: 0, across: 0, updown: 0, size: 0, stretch: 0 };
const roleFor = (job, blob) => ROLES.findIndex((role) => role.job === job && role.blob === blob);
// A room that hands out jobs in list order, so the checks know who has what.
function fullRoom() {
  const room = createRoom(() => 0);
  for (let n = 0; n < ROLES.length; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
  const who = (job, blob) => Object.entries(room.assignments(0))
    .find(([, role]) => role === roleFor(job, blob))[0];
  return { room, who };
}

test("reads only complete tilt messages", () => {
  assert.deepEqual(readTilt("abcd2345 -12.5 30"), { id: "abcd2345", roll: -12.5, pitch: 30 });
  for (const bad of ["", "abcd2345 12", "short 1 2", "abcd2345 a 2", "abcd2345 1 2 3"]) {
    assert.equal(readTilt(bad), null, bad);
  }
  assert.ok(isId(randomCode()));
});

test("ten people get five different controls on each blob", () => {
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const room = createRoom(random);
    for (let n = 0; n < 10; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
    assert.deepEqual(Object.values(room.assignments(0)).sort((a, b) => a - b), [...ROLES.keys()]);
    for (const blob of [0, 1]) assert.equal(room.count(0, blob), 5);
    room.hear({ id: person(10), roll: 0, pitch: 0 }, 0); // an eleventh doubles up
    assert.equal(room.count(0), 11);
  }
  assert.equal(new Set(ROLES.map((role) => role.name)).size, 10);
});

test("a small group is split evenly and can steer both blobs", () => {
  const room = createRoom();
  for (let n = 0; n < 4; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
  const jobs = Object.values(room.assignments(0)).map((i) => `${ROLES[i].blob} ${ROLES[i].job}`);
  assert.deepEqual(jobs.sort(), ["0 across", "0 updown", "1 across", "1 updown"]);
});

test("people get their job back after dropping out", () => {
  const room = createRoom();
  const say = (n, now) => room.hear({ id: person(n), roll: 0, pitch: 0 }, now);
  say(0, 0);
  const first = room.assignments(0)[person(0)];
  assert.equal(say(1, 10000), "joined"); // person 0 has gone quiet
  assert.equal(say(0, 11000), "joined");
  assert.equal(room.assignments(11000)[person(0)], first);
});

test("each blob follows its own people, and the joined blob follows both", () => {
  const { room, who } = fullRoom();
  room.hear({ id: who("across", 0), roll: 60, pitch: 0 }, 0);
  room.hear({ id: who("updown", 1), roll: 0, pitch: -500 }, 0);
  assert.equal(room.values(0, 0).across, 1);
  assert.equal(room.values(0, 1).across, 0);
  assert.equal(room.values(0, 1).updown, -1);
  assert.equal(room.values(0).across, 0.5);
  assert.deepEqual(Object.keys(room.values(0)), JOBS.map((each) => each.job));
});

test("limits how many can join", () => {
  const room = createRoom();
  for (let n = 0; n < SETTINGS.MAX_PEOPLE; n++) room.hear({ id: person(n), roll: 0, pitch: 0 }, 0);
  assert.equal(room.hear({ id: "onemore1", roll: 0, pitch: 0 }, 0), null);
});

test("each job changes its own part of the blob", () => {
  const still = shapeFrom(rest, 1);
  const changes = { hue: ["hue"], across: ["x"], updown: ["y"], size: ["size"],
    stretch: ["stretch"] };
  for (const [job, expected] of Object.entries(changes)) {
    const moved = shapeFrom({ ...rest, [job]: 0.5 }, 1);
    assert.deepEqual(Object.keys(still).filter((key) => moved[key] !== still[key]), expected, job);
  }
  assert.ok(shapeFrom(rest, 5).size > still.size);
  assert.equal(shapeFrom(rest, 500).size, shapeFrom(rest, 1000).size);
});

test("the blob settles on its target, and the edge fades to nothing", () => {
  const blob = createBlobState();
  const target = shapeFrom({ hue: 0.5, across: 1, updown: -1, size: 1, stretch: -1 }, 4);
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

test("both blobs can reach both sides from where they rest", () => {
  for (const home of PAIR.HOMES) {
    const x = (across) => shapeFrom({ ...rest, across }, 5, { home }).x;
    assert.deepEqual([x(0), zoneAt(x(-1), 0.5), zoneAt(x(1), 0.5)], [home, "left", "right"]);
  }
});

const screen = { width: 1600, height: 900 };
function targetsAt(first, second) {
  const at = (x) => ({ ...shapeFrom(rest, 5, { size: PAIR.SIZE }), x });
  return { pair: [at(first), at(second)], whole: { ...shapeFrom(rest, 10), x: (first + second) / 2 } };
}
// Runs for a while; returns the blobs as they end up.
function run(duo, targets, seconds, split = false) {
  let blobs;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    blobs = duo.move(targets, split && i === 0, 1 / 60, screen);
  }
  return blobs;
}

test("blobs apart stay apart; overlapping for a second joins them", () => {
  const duo = createDuo();
  assert.equal(run(duo, targetsAt(...PAIR.HOMES), 5).length, 2);
  run(duo, targetsAt(0.5, 0.5), 0.9);
  assert.equal(duo.joined(), false);
  assert.equal(run(duo, targetsAt(0.5, 0.5), 1.5).length, 1);
});

test("a brief pass over each other doesn't join them", () => {
  const duo = createDuo();
  for (let i = 0; i < 5; i++) {
    run(duo, targetsAt(0.5, 0.5), 0.8);
    run(duo, targetsAt(0.15, 0.85), 1);
  }
  assert.equal(duo.joined(), false);
});

test("a split pushes them apart, and gives time before they can rejoin", () => {
  const duo = createDuo();
  run(duo, targetsAt(0.5, 0.5), 3);
  assert.equal(duo.joined(), true);
  const [a, b] = run(duo, targetsAt(0.5, 0.5), 1, true);
  assert.equal(overlapping(a, b, screen.width, screen.height), false);
  run(duo, targetsAt(0.5, 0.5), PAIR.SETTLE_S - 1);
  assert.equal(duo.joined(), false);
  run(duo, targetsAt(0.5, 0.5), PAIR.MERGE_S + 2); // still on top of each other
  assert.equal(duo.joined(), true);
});

test("only a note held for two seconds splits, and only once", () => {
  const listen = createHeldNote();
  const play = (midi, seconds, loudness = 0.5) => {
    let times = 0;
    for (let i = 0; i < Math.round(seconds * 60); i++) times += listen(midi, loudness, 1 / 60);
    return times;
  };
  assert.equal(play(69, 1.8), 0);
  assert.equal(play(71, 1.8), 0); // changing note starts again
  assert.equal(play(71, 0.5), 1);
  assert.equal(play(71, 5), 0);
  play(null, 0.5);
  assert.equal(play(69, 1.2) + play(null, 0.1) + play(69, 1), 1); // a brief break is allowed
  play(null, 0.5);
  assert.equal(play(69, 1.2) + play(null, 0.5) + play(69, 1.2), 0);
  play(null, 0.5);
  assert.equal(play(69, 4, 0.05), 0); // too quiet, such as sound from the speakers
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

// A made-up recording: a tone with its overtones, at the sizes given.
function tone(hz, harmonics, size = 0.2, rate = 48000) {
  return Float32Array.from({ length: 4096 }, (_, i) => size * harmonics.reduce(
    (sum, part, n) => sum + part * Math.sin(2 * Math.PI * hz * (n + 1) * i / rate + n), 0));
}
const pitchOf = (hz) => 440 * 2 ** ((hz - 69) / 12);

test("hears every flute note, including ones with strong overtones", () => {
  for (const harmonics of [[1], [1, 0.4, 0.2], [0.4, 1, 0.5]]) {
    for (let midi = 60; midi <= 96; midi++) { // middle C up three octaves
      const heard = detectPitch(tone(pitchOf(midi), harmonics), 48000, MIC).midi;
      assert.equal(heard, midi, `${noteName(midi)} with ${harmonics}`);
    }
  }
  assert.equal(detectPitch(tone(440, [1], 0.2, 44100), 44100, MIC).midi, 69);
  assert.equal(noteName(69), "A4");
});

test("hears nothing in silence, a very quiet note or noise", () => {
  let seed = 1;
  const noise = Float32Array.from({ length: 4096 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4);
  for (const samples of [new Float32Array(4096), tone(440, [1], 0.005), noise]) {
    assert.equal(detectPitch(samples, 48000, MIC).midi, null);
  }
});

test("a note must be steady before it counts", () => {
  const track = createNoteTracker(3);
  assert.deepEqual([69, 69, 69, 81, 69, 69, null, null, null].map(track),
    [null, null, 69, 69, 69, 69, 69, 69, null]);
});

test("each zone has its own recording key", () => {
  assert.deepEqual(ZONES.map((zone) => zone.key).sort(), ["1", "2", "3", "4"]);
});

test("a recording is trimmed, levelled and faded", () => {
  const rate = 48000;
  const take = new Float32Array(rate * 3); // 1 s of playing in 3 s of silence
  for (let i = rate; i < rate * 2; i++) take[i] = 0.1 * Math.sin(2 * Math.PI * 440 * i / rate);
  const phrase = tidyPhrase(take, rate, PHRASE);
  assert.ok(Math.abs(phrase.length / rate - 1.1) < 0.03, String(phrase.length / rate));
  const peak = Math.max(...phrase.map(Math.abs));
  assert.ok(Math.abs(peak - PHRASE.PEAK) < 0.01, String(peak));
  assert.deepEqual([phrase[0], phrase.at(-1)].map(Math.abs), [0, 0]);
});

test("a silent or very short recording is thrown away", () => {
  assert.equal(tidyPhrase(new Float32Array(48000), 48000, PHRASE), null);
  const blip = new Float32Array(48000);
  blip.fill(0.5, 1000, 3000);
  assert.equal(tidyPhrase(blip, 48000, PHRASE), null);
});

test("sharpness turns the blur into a shape with an edge", () => {
  const inside = LOUDNESS.EDGE - 0.03, outside = LOUDNESS.EDGE + 0.03;
  for (const d of [0, 0.3, inside, outside, 1]) assert.equal(body(d, 0.36, 0), fade(d, 0.36));
  assert.equal(body(inside, 0.36, 1), 1);
  assert.equal(body(outside, 0.36, 1), 0);
  const drop = (sharpness) => body(inside, 0.36, sharpness) - body(outside, 0.36, sharpness);
  assert.ok(drop(0) < drop(0.5) && drop(0.5) < drop(1));
  for (const s of [0, 0.25, 0.5, 0.75, 1]) assert.ok(body(1, 0.36, s) < 1e-9, String(s));
});

test("the loudness follows the flute up and back down", () => {
  const settle = (level, follow = createEnvelope()) => {
    let value = 0;
    for (let i = 0; i < 300; i++) value = follow(level, 1 / 60);
    return value;
  };
  const decibels = (db) => 10 ** (db / 20);
  assert.equal(settle(0), 0);
  assert.equal(settle(decibels(LOUDNESS.QUIET_DB - 5)), 0);
  assert.ok(Math.abs(settle(decibels((LOUDNESS.QUIET_DB + LOUDNESS.LOUD_DB) / 2)) - 0.5) < 0.01);
  assert.ok(settle(decibels(LOUDNESS.LOUD_DB + 5)) > 0.99);
  const follow = createEnvelope();
  settle(1, follow);
  assert.ok(settle(0, follow) < 0.01);
});

test("silence leaves the phones' colour alone", () => {
  const quiet = createTrail();
  for (let i = 0; i < 100; i++) quiet.add(0, 1 / 60);
  for (const d of [0, 0.35, 0.7, 1]) {
    assert.deepEqual(tint(d, 200, quiet), tint(d, 200, null));
    assert.equal(tint(d, 200, quiet).hue, 200);
  }
});

test("a change in loudness travels from the middle to the edge as a ring", () => {
  const trail = createTrail();
  const run = (value, seconds) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) trail.add(value, 1 / 60);
  };
  run(0, 1);
  run(1, 0.1); // a short burst
  assert.ok(tint(0, 200, trail).lightness > tint(0, 200, null).lightness + 10);
  run(0, 0.5);
  assert.equal(trail.at(0).value, 0);
  assert.ok(trail.at(0.55).value > 0.9);
  run(0, 2);
  for (const delay of [0, 0.5, RINGS.TRAIL_S]) assert.equal(trail.at(delay).value, 0);
});

test("reads the thread board's lines", () => {
  assert.equal(readFall("value  724.0   resting 1156.6   fall  37.4%   TOUCHED"), 37.4);
  assert.equal(readFall("value  724.0   resting 1156.6   fall   38%   TOUCHED"), 38);
  assert.equal(readFall("value 1160.0   resting 1156.6   fall   -0%   -"), -0);
  for (const other of ["Resting value 1156.6 on GPIO4.", "", "lue 12 fall 3%"]) {
    assert.equal(readFall(other), null, other);
  }
});

test("the thread's notes are E minor pentatonic, rising", () => {
  const names = THREAD.NOTES.map(noteName);
  assert.ok(names.every((name) => "EGABD".includes(name[0])), names.join(" "));
  assert.deepEqual([names[0], names.at(-1)], ["E3", "E5"]);
  assert.ok(THREAD.NOTES.every((midi, i) => i === 0 || midi > THREAD.NOTES[i - 1]));
});

test("a bigger fall plays a higher note, from silence to the top", () => {
  const play = createThreadNotes();
  const hold = (percent) => [1, 2, 3].map(() => play(percent)).at(-1);
  const hold5 = (percent) => [1, 2, 3, 4, 5].map(() => play(percent)).at(-1);
  assert.equal(hold5(0), null);
  assert.equal(hold5(THREAD.START - 0.5), null);
  const rising = [];
  for (let percent = THREAD.START; percent <= 60; percent += 0.5) rising.push(hold5(percent));
  assert.deepEqual([...new Set(rising)], THREAD.NOTES);
  assert.equal(hold(THREAD.STOP - 1), null);
});

test("the thread's note doesn't flicker or jump on one odd reading", () => {
  const play = createThreadNotes();
  const edge = noteEdges()[3];
  for (let i = 0; i < 5; i++) play(edge - 0.5);
  const heard = new Set();
  for (let i = 0; i < 30; i++) heard.add(play(edge + (i % 2 ? 0.4 : -0.4)));
  assert.equal(heard.size, 1);
  assert.equal(play(80), [...heard][0]); // a single spike is ignored
});

test("each higher note has a wider band than the one below", () => {
  const edges = noteEdges();
  const widths = edges.slice(1).map((edge, i) => edge - edges[i]);
  assert.equal(edges[0], THREAD.START);
  assert.ok(Math.abs(edges.at(-1) - THREAD.FULL) < 1e-9);
  assert.equal(widths.length, THREAD.NOTES.length);
  assert.ok(widths.every((width, i) => width > (i ? widths[i - 1] : 1.5)), widths.join(" "));
});

test("every script is checked for updates before a page starts", () => {
  const folder = new URL("../", import.meta.url);
  const scripts = fs.readdirSync(folder).filter((name) => name.endsWith(".js") && name !== "start.js");
  assert.deepEqual([...FILES].sort(), scripts.sort());
});
