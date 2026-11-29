// The thread box in the bottom corner of the screen. T connects and disconnects.

import { THREAD } from "./config.js";
import { noteName } from "./pitch.js";
import { openThreadPort } from "./serial.js";
import { createThreadNotes, readFall } from "./thread.js";

const element = (id) => document.getElementById(id);

// onNote is told the note to play (a MIDI number) or null, with every reading.
export function createThread(onNote) {
  let port = null;
  let busy = false;
  let silence; // timer that stops the note if readings stop arriving

  function show(note, detail, percent = 0) {
    element("thread").hidden = false;
    element("thread-note").textContent = note;
    element("thread-detail").textContent = detail;
    element("thread-level").style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function quiet() {
    clearTimeout(silence);
    onNote(null);
  }

  async function connect() {
    show("...", "Choose the board if the browser asks. Don't touch the thread yet.");
    const notes = createThreadNotes();
    port = await openThreadPort((line) => {
      const percent = readFall(line);
      if (percent === null) return;
      const midi = notes(percent);
      show(midi === null ? "–" : noteName(midi), `Thread: ${percent}%`, percent);
      clearTimeout(silence);
      silence = setTimeout(quiet, THREAD.LOST_MS);
      onNote(midi);
    }, () => {
      port = null;
      quiet();
      show("!", "The board disappeared. Check the USB lead, then press T.");
    });
    show("–", "Connected. Waiting for readings...");
  }

  return {
    async toggle() {
      if (busy) return;
      busy = true;
      try {
        if (port) {
          const closing = port;
          port = null;
          await closing.close();
          quiet();
          element("thread").hidden = true;
        } else {
          await connect();
        }
      } catch (error) {
        console.error("Thread connection failed:", error);
        show("!", error.name === "NotFoundError" ? "No board chosen. Press T to try again."
          : error.name === "InvalidStateError" || error.name === "NetworkError"
            ? "Could not open the port. Close the serial monitor, then press T."
            : "Thread: " + error.message);
      }
      busy = false;
    },
    quiet,
  };
}
