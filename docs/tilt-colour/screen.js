// The laptop page: a full screen of colour that follows the phone.

import { SETTINGS, isChannel } from "./config.js";
import { openLink } from "./link.js";
import { colourFromHue, glideHue, hueFromRoll } from "./mapping.js";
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

let target = null; // the hue the phone is asking for
let shown = null;  // the hue on screen now
let lastHeard = 0;
let lastFrame = 0;

function onRoll(text) {
  const roll = Number(text);
  if (text === "" || !Number.isFinite(roll)) return;
  if (target === null) element("panel").hidden = true; // first message: clear the screen
  target = hueFromRoll(roll);
  lastHeard = Date.now();
}

function draw(time) {
  if (target !== null) {
    const fraction = 1 - Math.exp(-(time - lastFrame) / SETTINGS.GLIDE_MS);
    shown = shown === null ? target : glideHue(shown, target, fraction);
    document.body.style.background = colourFromHue(shown);
  }
  lastFrame = time;
  requestAnimationFrame(draw);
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
  listen: "roll",
  onMessage: onRoll,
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

keepAwake();
requestAnimationFrame(draw);
