// The laptop page: two blobs that everyone shapes together.

import { drawBlob } from "./blob.js";
import { PAIR, ROLES, SETTINGS, ZONES, isChannel, randomCode } from "./config.js";
import { createDuo, createHeldNote } from "./duo.js";
import { createFlute } from "./flute.js";
import { openLink } from "./link.js";
import { createRoom, readTilt } from "./room.js";
import { createEnvelope, createTrail, shapeFrom } from "./shape.js";
import { createSound } from "./sound.js";
import { loadPhrases } from "./store.js";
import { createThread } from "./thread-box.js";
import { keepAwake } from "./wake.js";
import { zoneAt } from "./zones.js";

const element = (id) => document.getElementById(id);
const canvas = element("blob");
const room = createRoom();
const duo = createDuo();
const heldNote = createHeldNote();
const sound = createSound();
const flute = createFlute(sound);
// Quiet while recording, so it isn't captured with the flute.
const thread = createThread((midi) => sound.note(flute.recording() ? null : midi));
const envelope = createEnvelope();
const trail = createTrail();
let zones = []; // the sound zone each blob is in
let loopsOn = true; // L turns the zones' loops and notes off and on
let link = null;
let lastFrame = 0;
let started = false; // true once there are blobs to show

// A random channel code, made once and kept, so the QR code stays the same.
function channelCode() {
  const key = `tiltTogetherChannel${SETTINGS.ROUND}`;
  let code = localStorage.getItem(key) ?? "";
  if (!isChannel(code)) {
    code = randomCode();
    localStorage.setItem(key, code);
  }
  return code;
}

function showCode(channel) {
  const address = new URL("phone.html?c=" + channel, location.href).href;
  element("address").href = element("address").textContent = address;
  if (typeof qrcode === "undefined") {
    element("code").textContent = "The QR code library did not load. Type the address instead.";
    return;
  }
  const code = qrcode(0, "M");
  code.addData(address);
  code.make();
  element("code").innerHTML = code.createSvgTag({ cellSize: 8, margin: 16, scalable: true });
}

function showCount() {
  const people = room.count();
  element("count").textContent = people === 0 ? "Nobody yet" : `${people} joined`;
}

const tellPhones = () => link?.send("screen", JSON.stringify(room.assignments()));

function onMessage(text) {
  const reading = readTilt(text);
  if (!reading) return;
  if (room.hear(reading) !== "joined") return;
  const job = ROLES[room.assignments()[reading.id]];
  console.log(`${reading.id} joined as ${job.name}: blob ${job.blob + 1}, ${job.job}, by ${job.axis}`);
  started = true;
  // Once enough are in, it stays small, even if some people then drop out.
  if (room.count() >= SETTINGS.QR_BIG_UNTIL) element("panel").classList.add("corner");
  tellPhones(); // straight away, so the new phone gets its colour
  showCount();
}

function draw(time) {
  requestAnimationFrame(draw); // first, so one failed frame can't stop the rest
  const elapsed = time - lastFrame;
  lastFrame = time;
  const heard = flute.update(time); // works before anyone has joined
  const loud = envelope(heard.level, elapsed / 1000);
  trail.add(loud, elapsed / 1000);
  // The blobs appear when someone joins, or to try it out with just the flute.
  started ||= flute.listening();
  if (!started) return;
  const now = Date.now();
  const targets = {
    pair: PAIR.HOMES.map((home, i) => shapeFrom(room.values(now, i), room.count(now, i),
      { home, hueOffset: PAIR.HUE_OFFSETS[i], size: PAIR.SIZE })),
    whole: shapeFrom(room.values(now), room.count(now)),
  };
  const held = heldNote(heard.midi, loud, elapsed / 1000);
  const wasJoined = duo.joined();
  const blobs = duo.move(targets, held, elapsed / 1000, canvas);
  if (duo.joined() !== wasJoined) console.log(wasJoined ? "Split apart" : "Joined");
  canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  for (const blob of blobs) drawBlob(canvas, blob, loud, trail);
  zones = blobs.map((blob, i) => zoneAt(blob.x, blob.y, zones[i]));
  // Quiet while muted or recording.
  const silent = !loopsOn || flute.recording();
  sound.play(silent ? [] : [...new Set(zones.filter(Boolean))]);
}

// Sound needs one click or key press first. The hint stays until it has worked.
function enableSound() {
  sound.unlock();
  setTimeout(() => element("sound-hint").hidden = sound.ready(), 200);
}

// The picture is all soft edges, so one canvas pixel per page pixel is plenty.
function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function goFullScreen() {
  if (document.fullscreenElement) return;
  document.documentElement.requestFullscreen().catch((error) => {
    element("status").textContent = "Full screen was refused: " + error.message;
  });
}

const channel = channelCode();
showCode(channel);
link = openLink({
  channel,
  listen: "tilt",
  onMessage,
  onState(connected, text) {
    element("status").textContent = connected ? "Ready." : text;
    if (connected) tellPhones();
  },
});

setInterval(() => {
  tellPhones();
  showCount();
}, SETTINGS.SCREEN_REPORT_MS);

element("full").addEventListener("click", goFullScreen);
document.body.addEventListener("click", (event) => {
  if (!element("panel").contains(event.target)) goFullScreen();
});
document.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else goFullScreen();
  }
  if (key === "q") element("panel").hidden = !element("panel").hidden;
  if (key === "m") flute.toggle();
  if (key === "t") thread.toggle();
  if (key === "l") {
    loopsOn = !loopsOn;
    element("muted").hidden = loopsOn;
  }
  const zoneToRecord = ZONES.find((each) => each.key === key);
  if (zoneToRecord) flute.record(zoneToRecord);
});
// Hide the mouse pointer on the projector once it stops moving.
let pointerTimer;
document.addEventListener("mousemove", () => {
  document.body.classList.remove("still");
  clearTimeout(pointerTimer);
  pointerTimer = setTimeout(() => document.body.classList.add("still"), 2000);
});

document.addEventListener("pointerdown", enableSound);
document.addEventListener("keydown", enableSound);
// Drawing stops in a hidden window, so stop the sound too.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  sound.play([]);
  thread.quiet();
});

loadPhrases()
  .then((saved) => {
    for (const [name, { samples, sampleRate }] of saved) sound.setPhrase(name, samples, sampleRate);
    flute.refresh();
    console.log(`Loaded ${saved.length} recorded phrase(s)`);
  })
  .catch((error) => console.error("Could not load saved phrases:", error));

window.addEventListener("resize", fitCanvas); // also when full screen starts or ends
fitCanvas();
keepAwake();
requestAnimationFrame(draw);
