// The phone page: sends the tilt, and shows the colour the screen has given.
// It deliberately doesn't say what the person controls.

import { ROLES, SETTINGS, isChannel, isId, randomCode } from "./config.js";
import { openLink } from "./link.js";
import { keepAwake } from "./wake.js";

const element = (id) => document.getElementById(id);
const say = (text) => element("status").textContent = text;

const channel = (new URLSearchParams(location.search).get("c") ?? "").trim().toLowerCase();

// Each browser tab is one person, and stays the same person if reloaded.
function personId() {
  let id = sessionStorage.getItem("tiltTogetherId") ?? "";
  if (!isId(id)) {
    id = randomCode();
    sessionStorage.setItem("tiltTogetherId", id);
  }
  return id;
}

let id = "";
let link = null;
let tilt = null; // { roll, pitch } in degrees
let sent = null;
let sentAt = 0;
let screenAt = 0;
let role = null;
let relay = { connected: false, text: "Connecting..." };

function onTilt(event) {
  if (event.gamma === null || event.beta === null) return;
  // gamma: -90 (rolled left) to 90 (right). beta: positive is the top edge raised.
  tilt = { roll: event.gamma, pitch: event.beta };
}

function onScreen(text) {
  let assignments;
  try {
    assignments = JSON.parse(text);
  } catch {
    return console.warn("Ignored a message that wasn't from the screen");
  }
  screenAt = Date.now();
  const given = ROLES[assignments?.[id]];
  if (!given) return;
  role = given;
  document.body.style.background = role.colour;
  element("heading").textContent = `You are ${role.name}`;
}

function send() {
  if (tilt === null || document.hidden) return;
  const now = Date.now();
  const moved = sent === null ||
    Math.abs(tilt.roll - sent.roll) >= SETTINGS.SEND_CHANGE ||
    Math.abs(tilt.pitch - sent.pitch) >= SETTINGS.SEND_CHANGE;
  if (!moved && now - sentAt < SETTINGS.KEEP_ALIVE_MS) return;
  link.send("tilt", `${id} ${tilt.roll.toFixed(1)} ${tilt.pitch.toFixed(1)}`);
  sent = tilt;
  sentAt = now;
}

// Says which part of the chain is working, so a problem is easy to place.
function report() {
  if (!relay.connected) say(relay.text);
  else if (tilt === null) say("Waiting for tilt readings. Does this phone have a motion sensor?");
  else if (Date.now() - screenAt > SETTINGS.SILENT_MS) {
    say("Can't see the screen yet. Is the laptop page open?");
  } else if (!role) say("Joining...");
  else say("You're in. Watch the big screen.");
}

async function join() {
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
  id = personId();
  window.addEventListener("deviceorientation", onTilt);
  link = openLink({
    channel,
    listen: "screen",
    onMessage: onScreen,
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
  say("Scan the QR code on the big screen to open this page.");
} else if (!window.isSecureContext) {
  element("start").hidden = true;
  say("Tilt sensors need an https address.");
} else {
  element("start").addEventListener("click", join);
}
