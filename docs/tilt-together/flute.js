// The flute readout in the top corner of the screen. M turns listening on and off.

import { MIC } from "./config.js";
import { openMic } from "./mic.js";
import { noteName } from "./pitch.js";

const element = (id) => document.getElementById(id);

export function createFlute() {
  let mic = null;
  let busy = false;

  function show(note, detail) {
    element("flute").hidden = false;
    element("note").textContent = note;
    element("note-detail").textContent = detail;
  }

  function off() {
    mic?.close();
    mic = null;
    element("flute").hidden = true;
  }

  return {
    async toggle() {
      if (busy) return;
      if (mic) return off();
      busy = true;
      show("...", "Starting the microphone. Allow it if the browser asks.");
      try {
        mic = await openMic();
      } catch (error) {
        console.error("Microphone failed:", error);
        show("!", error.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it for this page, then press M."
          : "Could not open the microphone: " + error.message);
      }
      busy = false;
    },
    // Returns the note being played (a MIDI number), or null.
    update(time) {
      if (!mic) return null;
      const { level, midi, hz } = mic.read(time);
      const source = mic.found ? `${mic.name}, channel ${MIC.CHANNEL}`
        : `"${MIC.DEVICE}" not found. Using ${mic.name}`;
      show(midi === null ? "–" : noteName(midi),
        mic.working() ? `${hz ? Math.round(hz) + " Hz · " : ""}${source}`
          : "The microphone stopped. Press M twice to restart it.");
      // The bar runs from -60 dB (empty) to 0 dB (full).
      const loud = Math.max(0, Math.min(1, 1 + Math.log10(level || 1e-6) / 3));
      element("level").style.width = `${Math.round(loud * 100)}%`;
      return midi;
    },
  };
}
