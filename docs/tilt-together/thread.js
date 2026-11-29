// Turns the conductive thread's readings into notes.

import { THREAD } from "./config.js";

// A line from the board looks like "value 724.0   resting 1156.6   fall  37.4%   ...".
// Returns the fall as a percentage, or null if it isn't a reading.
export function readFall(line) {
  const found = /^value\s.*\sfall\s+(-?\d+(?:\.\d+)?)%/.exec(line);
  return found ? Number(found[1]) : null;
}

// Where each note's band of fall begins, in %, with the end of the last one. Each
// band is wider than the one below by the same amount.
export function noteEdges() {
  const { NOTES, START, FULL, FIRST_BAND } = THREAD;
  const count = NOTES.length;
  const growth = (FULL - START - count * FIRST_BAND) / (count * (count - 1) / 2);
  return Array.from({ length: count + 1 },
    (_, i) => START + i * FIRST_BAND + growth * (i * (i - 1) / 2));
}

// Give it each fall percentage; it returns the note (a MIDI number), or null.
export function createThreadNotes() {
  const { NOTES, START, STOP, HYSTERESIS, SMOOTH } = THREAD;
  const edges = noteEdges();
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
    const wanted = Math.max(0, edges.slice(0, NOTES.length).findLastIndex((edge) => value >= edge));
    // A new note only once clearly outside the band, so it doesn't flicker.
    const margin = step === null ? 0 : HYSTERESIS * (edges[step + 1] - edges[step]);
    if (step === null || value >= edges[step + 1] + margin
      || value < edges[step] - margin) step = wanted;
    return NOTES[step];
  };
}
