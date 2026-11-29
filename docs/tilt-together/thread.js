// Turns the conductive thread's readings into notes.

import { THREAD } from "./config.js";

// A line from the board looks like "value 724.0   resting 1156.6   fall  37.4%   ...".
// Returns the fall as a percentage, or null if it isn't a reading.
export function readFall(line) {
  const found = /^value\s.*\sfall\s+(-?\d+(?:\.\d+)?)%/.exec(line);
  return found ? Number(found[1]) : null;
}

// Give it each fall percentage; it returns the note (a MIDI number), or null.
export function createThreadNotes() {
  const { NOTES, START, STOP, FULL, HYSTERESIS, SMOOTH } = THREAD;
  const width = (FULL - START) / NOTES.length; // percent of fall for each note
  const recent = [];
  let step = null; // which note is sounding

  return (percent) => {
    recent.push(percent);
    if (recent.length > SMOOTH) recent.shift();
    // The middle value ignores a single odd reading.
    const value = [...recent].sort((a, b) => a - b)[recent.length >> 1];
    if (value < (step === null ? START : STOP)) {
      step = null;
      return null;
    }
    const wanted = Math.max(0, Math.min(NOTES.length - 1, Math.floor((value - START) / width)));
    // A new note only once clearly past the edge, so it doesn't flicker between two.
    if (step === null || value >= START + (step + 1) * width + HYSTERESIS
      || value < START + step * width - HYSTERESIS) step = wanted;
    return NOTES[step];
  };
}
