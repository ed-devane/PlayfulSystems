// The phone page: reads the tilt and sends the roll angle to the laptop.

import { SETTINGS, isChannel } from "./config.js";
import { openLink } from "./link.js";
import { colourFromHue, hueFromRoll } from "./mapping.js";
import { keepAwake } from "./wake.js";

const element = (id) => document.getElementById(id);
const say = (text) => element("status").textContent = text;

const channel = (new URLSearchParams(location.search).get("c") ?? "").trim().toLowerCase();

let link = null;
let roll = null;
let sentRoll = null;
let sentAt = 0;
let screenAt = 0;
let relay = { connected: false, text: "Connecting..." };

function onTilt(event) {
  if (event.gamma === null) return;
  roll = event.gamma; // -90 (rolled left) to 90 (rolled right)
  const colour = colourFromHue(hueFromRoll(roll));
  document.body.style.background = colour;
  element("roll").textContent = `Roll ${roll.toFixed(0)}°`;
}

function send() {
  if (roll === null || document.hidden) return;
  const now = Date.now();
  const moved = sentRoll === null || Math.abs(roll - sentRoll) >= SETTINGS.SEND_CHANGE;
  if (!moved && now - sentAt < SETTINGS.KEEP_ALIVE_MS) return;
  link.send("roll", roll.toFixed(1));
  sentRoll = roll;
  sentAt = now;
}

// Says which part of the chain is working, so a problem is easy to place.
function report() {
  if (!relay.connected) say(relay.text);
  else if (roll === null) say("Waiting for tilt readings. Does this phone have a motion sensor?");
  else if (Date.now() - screenAt > SETTINGS.SILENT_MS) {
    say("Can't see the screen yet. Is the laptop page open with this QR code?");
  } else say("Linked to the screen.");
}

async function start() {
  // iPhones only allow motion access straight after a tap.
  try {
    if (typeof window.DeviceOrientationEvent?.requestPermission === "function") {
      const answer = await DeviceOrientationEvent.requestPermission();
      if (answer !== "granted") {
        say("Motion access was refused. Close this tab, scan again and allow it.");
        return;
      }
    }
  } catch (error) {
    say("Could not get motion access: " + error.message);
    return;
  }
  element("start").hidden = true;
  window.addEventListener("deviceorientation", onTilt);
  link = openLink({
    channel,
    listen: "screen",
    onMessage: () => screenAt = Date.now(),
    onState: (connected, text) => relay = { connected, text },
  });
  if (!link) {
    say("The connection library did not load. Check the internet and reload.");
    return;
  }
  keepAwake();
  setInterval(send, SETTINGS.SEND_EVERY_MS);
  setInterval(report, 500);
}

if (!isChannel(channel)) {
  element("start").hidden = true;
  say("Scan the QR code on the laptop screen to open this page.");
} else if (!window.isSecureContext) {
  element("start").hidden = true;
  say("Tilt sensors need an https address.");
} else {
  element("start").addEventListener("click", start);
}
