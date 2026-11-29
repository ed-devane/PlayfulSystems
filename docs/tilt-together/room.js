// Who has joined, which job each was given, and what they add up to.

import { ROLES, SETTINGS, isId } from "./config.js";

const limit = (value) => Math.min(1, Math.max(-1, value));

// A phone's message is "id roll pitch". Returns null if it isn't that.
export function readTilt(text) {
  const [id, ...numbers] = text.trim().split(" ");
  const [roll, pitch] = numbers.map(Number);
  if (numbers.length !== 2 || !isId(id) || !Number.isFinite(roll) || !Number.isFinite(pitch)) {
    return null;
  }
  return { id, roll, pitch };
}

export function createRoom() {
  const people = new Map(); // id -> { role, roll, pitch, heard }

  const isHere = (person, now) => now - person.heard < SETTINGS.SILENT_MS;
  const here = (now) => [...people.values()].filter((person) => isHere(person, now));

  // The job with the fewest people on it; the earliest in the list if tied.
  function freestRole(now) {
    const counts = ROLES.map(() => 0);
    for (const person of here(now)) counts[person.role]++;
    return counts.indexOf(Math.min(...counts));
  }

  return {
    // Records a reading. Returns "joined", "moved", or null if the room is full.
    hear({ id, roll, pitch }, now = Date.now()) {
      for (const [other, person] of people) {
        if (now - person.heard > SETTINGS.REMEMBER_MS) people.delete(other);
      }
      const known = people.get(id);
      const wasHere = known !== undefined && isHere(known, now);
      if (!wasHere && here(now).length >= SETTINGS.MAX_PEOPLE) return null;
      const role = known?.role ?? freestRole(now);
      people.set(id, { role, roll, pitch, heard: now });
      return wasHere ? "moved" : "joined";
    },

    count: (now = Date.now()) => here(now).length,

    // { id: role number } for everyone present, to tell the phones.
    assignments(now = Date.now()) {
      return Object.fromEntries(
        [...people].filter(([, person]) => isHere(person, now)).map(([id, p]) => [id, p.role]));
    },

    // One value from -1 to 1 for each job: the average of the people on it.
    // A job nobody has rests at 0.
    values(now = Date.now()) {
      const present = here(now);
      return Object.fromEntries(ROLES.map((role, index) => {
        const range = role.axis === "roll" ? SETTINGS.ROLL_RANGE : SETTINGS.PITCH_RANGE;
        const readings = present.filter((p) => p.role === index).map((p) => limit(p[role.axis] / range));
        const total = readings.reduce((sum, value) => sum + value, 0);
        return [role.job, readings.length ? total / readings.length : 0];
      }));
    },
  };
}
