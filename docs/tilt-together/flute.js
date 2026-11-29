// The flute box in the top corner of the screen. M turns listening on and off, and
// keys 1 to 4 record a phrase for a sound zone.

import { MIC, PHRASE, ZONES } from "./config.js";
import { openMic } from "./mic.js";
import { tidyPhrase } from "./phrase.js";
import { noteName } from "./pitch.js";
import { savePhrase } from "./store.js";

const element = (id) => document.getElementById(id);

export function createFlute(sound) {
  let mic = null;
  let busy = false;
  let take = null; // the recording under way: { zone, recording, started }

  function show(note, detail) {
    element("flute").hidden = false;
    element("note").textContent = note;
    element("note-detail").textContent = detail;
  }

  const say = (text) => element("take").textContent = text;

  function listPhrases() {
    element("phrases").textContent = "Phrases: " + ZONES
      .map((zone) => `${zone.key} ${zone.name} ${sound.hasPhrase(zone.name) ? "✓" : "–"}`)
      .sort().join(", ");
  }

  function off() {
    mic?.close();
    mic = null;
    say("");
    element("flute").hidden = true;
  }

  async function finish() {
    const { zone, recording } = take;
    take = null;
    busy = true;
    say("Saving...");
    try {
      const { samples, sampleRate } = await recording.stop();
      const phrase = tidyPhrase(samples, sampleRate, PHRASE);
      if (!phrase) {
        say(`Too short or quiet, so the ${zone.name} sound is unchanged.`);
      } else {
        sound.setPhrase(zone.name, phrase, sampleRate);
        listPhrases();
        const length = `${(phrase.length / sampleRate).toFixed(1)} s`;
        try {
          await savePhrase(zone.name, phrase, sampleRate);
          say(`Saved ${length} as the ${zone.name} sound.`);
        } catch (error) {
          console.error("Could not save the phrase:", error);
          say(`Using ${length} for ${zone.name}, but it will be lost on reload.`);
        }
      }
    } catch (error) {
      console.error("Recording failed:", error);
      say("The recording failed: " + error.message);
    }
    busy = false;
  }

  return {
    async toggle() {
      if (busy || take) return;
      if (mic) return off();
      busy = true;
      show("...", "Starting the microphone. Allow it if the browser asks.");
      listPhrases();
      try {
        mic = await openMic();
        say("Press 1 to 4 to record, and again to stop.");
      } catch (error) {
        console.error("Microphone failed:", error);
        show("!", error.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it for this page, then press M."
          : "Could not open the microphone: " + error.message);
      }
      busy = false;
    },
    // Starts recording for a zone, or stops the recording under way.
    record(zone) {
      if (busy) return;
      if (take) return finish();
      if (!mic) {
        show("–", "");
        listPhrases();
        return say("Press M to start the microphone first.");
      }
      try {
        take = { zone, recording: mic.record(), started: performance.now() };
      } catch (error) {
        console.error("Recording failed:", error);
        say("Could not record: " + error.message);
      }
    },
    recording: () => take !== null,
    refresh: listPhrases,
    listening: () => mic !== null,
    // Returns what is being heard: the note (a MIDI number, or null) and how loud
    // it is (0 to 1).
    update(time) {
      if (!mic) return { midi: null, level: 0 };
      const { level, midi, hz } = mic.read(time);
      const source = mic.found ? `${mic.name}, channel ${MIC.CHANNEL}`
        : `"${MIC.DEVICE}" not found. Using ${mic.name}`;
      show(midi === null ? "–" : noteName(midi),
        mic.working() ? `${hz ? Math.round(hz) + " Hz · " : ""}${source}`
          : "The microphone stopped. Press M twice to restart it.");
      // The bar runs from -60 dB (empty) to 0 dB (full).
      const loud = Math.max(0, Math.min(1, 1 + Math.log10(level || 1e-6) / 3));
      element("level").style.width = `${Math.round(loud * 100)}%`;
      if (take) {
        const seconds = (performance.now() - take.started) / 1000;
        say(`● Recording ${take.zone.name}: ${seconds.toFixed(1)} s. Press 1 to 4 to stop.`);
        if (seconds >= PHRASE.MAX_S) finish();
      }
      element("flute").classList.toggle("recording", take !== null);
      return { midi, level: mic.working() ? level : 0 };
    },
  };
}
