// Who has joined, which job on which blob each was given, and what they add up to.

import { JOBS, ROLES, SETTINGS, isId } from "./config.js";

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

export function createRoom(random = Math.random) {
  const people = new Map(); // id -> { role, roll, pitch, heard }

  const isHere = (person, now) => now - person.heard < SETTINGS.SILENT_MS;
  const here = (now) => [...people.values()].filter((person) => isHere(person, now));
  const onBlob = (list, blob) => blob === null
    ? list : list.filter((person) => ROLES[person.role].blob === blob);

  // A job picked by chance from those with the fewest people, keeping the blobs
  // even. Moving jobs go out first, so a small group can still steer.
  function freeRole(now) {
    const present = here(now);
    const counts = ROLES.map((_, index) => present.filter((p) => p.role === index).length);
    const keepLowest = (list, score) => {
      const lowest = Math.min(...list.map(score));
      return list.filter((index) => score(index) === lowest);
    };
    let choices = keepLowest([...ROLES.keys()], (index) => counts[index]);
    choices = keepLowest(choices, (index) => onBlob(present, ROLES[index].blob).length);
    choices = keepLowest(choices, (index) => (ROLES[index].moves ? 0 : 1));
    return choices[Math.floor(random() * choices.length)];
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
      const role = known?.role ?? freeRole(now);
      people.set(id, { role, roll, pitch, heard: now });
      return wasHere ? "moved" : "joined";
    },

    // How many are present, on one blob or (null) altogether.
    count: (now = Date.now(), blob = null) => onBlob(here(now), blob).length,

    // { id: role number } for everyone present, to tell the phones.
    assignments(now = Date.now()) {
      return Object.fromEntries(
        [...people].filter(([, person]) => isHere(person, now)).map(([id, p]) => [id, p.role]));
    },

    // One value from -1 to 1 for each job: the average of the people on it, for
    // one blob or (null) for both together. A job nobody has rests at 0.
    values(now = Date.now(), blob = null) {
      const present = onBlob(here(now), blob);
      return Object.fromEntries(JOBS.map(({ job, axis }) => {
        const range = axis === "roll" ? SETTINGS.ROLL_RANGE : SETTINGS.PITCH_RANGE;
        const readings = present.filter((p) => ROLES[p.role].job === job)
          .map((p) => limit(p[axis] / range));
        const total = readings.reduce((sum, value) => sum + value, 0);
        return [job, readings.length ? total / readings.length : 0];
      }));
    },
  };
}
