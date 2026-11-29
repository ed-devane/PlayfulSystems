// The laptop page: a soft blob of colour on black that follows the phone.

import { drawBlob } from "./blob.js";
import { SETTINGS, isChannel } from "./config.js";
import { openLink } from "./link.js";
import { glideHue, hueFromRoll, positionFromTilt, readTilt } from "./mapping.js";
import { createMotion } from "./motion.js";
import { keepAwake } from "./wake.js";

const element = (id) => document.getElementById(id);

// A random channel code, made once and kept, so the QR code stays the same.
function channelCode() {
  let code = localStorage.getItem("tiltColourChannel") ?? "";
  if (!isChannel(code)) {
    const letters = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes
    const random = crypto.getRandomValues(new Uint8Array(8));
    code = Array.from(random, (n) => letters[n % letters.length]).join("");
    localStorage.setItem("tiltColourChannel", code);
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

const canvas = element("blob");
const motion = createMotion();

let target = null; // where the phone is asking for: { hue, x, y }
let hue = null;    // the hue on screen now
let lastHeard = 0;
let lastFrame = 0;

function onTilt(text) {
  const tilt = readTilt(text);
  if (!tilt) return;
  if (target === null) element("panel").hidden = true; // first message: clear the screen
  target = { hue: hueFromRoll(tilt.roll), ...positionFromTilt(tilt.roll, tilt.pitch) };
  lastHeard = Date.now();
}

function draw(time) {
  requestAnimationFrame(draw); // first, so one failed frame can't stop the rest
  const elapsed = time - lastFrame;
  lastFrame = time;
  if (target !== null) {
    const fraction = 1 - Math.exp(-elapsed / SETTINGS.GLIDE_MS);
    hue = hue === null ? target.hue : glideHue(hue, target.hue, fraction);
    motion.move(target, elapsed / 1000);
    drawBlob(canvas, motion.state, hue);
  }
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

const link = openLink({
  channel,
  listen: "tilt",
  onMessage: onTilt,
  onState(connected, text) {
    element("status").textContent = connected ? "Ready. Waiting for the phone." : text;
    if (connected) link?.send("screen", "here");
  },
});

setInterval(() => {
  link?.send("screen", "here");
  element("lost").hidden = target === null || Date.now() - lastHeard < SETTINGS.SILENT_MS;
}, SETTINGS.SCREEN_REPORT_MS);

element("full").addEventListener("click", goFullScreen);
document.body.addEventListener("click", (event) => {
  if (!element("panel").contains(event.target)) goFullScreen();
});
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else goFullScreen();
  }
  if (key === "q") element("panel").hidden = !element("panel").hidden;
});
// Hide the mouse pointer on the projector once it stops moving.
let pointerTimer;
document.addEventListener("mousemove", () => {
  document.body.classList.remove("still");
  clearTimeout(pointerTimer);
  pointerTimer = setTimeout(() => document.body.classList.add("still"), 2000);
});

window.addEventListener("resize", fitCanvas); // also when full screen starts or ends
fitCanvas();
keepAwake();
requestAnimationFrame(draw);
