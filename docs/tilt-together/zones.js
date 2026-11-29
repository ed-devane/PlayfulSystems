// Which sound zone the middle of the blob is in.

import { GRID, SOUND, ZONES } from "./config.js";

// margin makes the zone a little bigger all round.
function inside(zone, x, y, margin = 0) {
  return x >= zone.columns[0] / GRID.columns - margin
    && x < (zone.columns[1] + 1) / GRID.columns + margin
    && y >= zone.rows[0] / GRID.rows - margin
    && y < (zone.rows[1] + 1) / GRID.rows + margin;
}

// x and y are shares of the screen, 0 to 1. Returns a zone name or null.
// A zone already playing is held until clearly left, so a wobble on the edge
// doesn't make it stutter.
export function zoneAt(x, y, current = null) {
  const playing = ZONES.find((zone) => zone.name === current);
  if (playing && inside(playing, x, y, SOUND.EDGE)) return current;
  return ZONES.find((zone) => inside(zone, x, y))?.name ?? null;
}
