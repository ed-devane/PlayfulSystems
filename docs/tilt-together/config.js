// All the settings in one place. The laptop page and the phone page share them.

// What can be controlled on a blob. "axis" is the tilt that works it. The ones that
// move a blob are handed out first.
export const JOBS = [
  { job: "across",  axis: "roll",  moves: true },
  { job: "updown",  axis: "pitch", moves: true },
  { job: "hue",     axis: "roll" },
  { job: "size",    axis: "pitch" },
  { job: "stretch", axis: "roll" },
];

// What each person's phone shows: the first five are on blob 1, the rest on blob 2.
// The phone doesn't say which blob or which job.
const LOOKS = [
  ["Blue", "#3f7cff"], ["Green", "#2fd06b"], ["Pink", "#ff4fa3"], ["Orange", "#ff9130"],
  ["Purple", "#a463ff"], ["Yellow", "#ffe03d"], ["Red", "#ff4040"],
  ["Turquoise", "#25d6d6"], ["Grey", "#9aa3ab"], ["Brown", "#a9714b"],
];
export const ROLES = LOOKS.map(([name, colour], i) => (
  { ...JOBS[i % JOBS.length], blob: Math.floor(i / JOBS.length), name, colour }));

// The two blobs, and how they join and split.
export const PAIR = {
  HOMES: [0.3, 0.7],      // where each rests, across the screen
  HUE_OFFSETS: [0, 150],  // so they start in different colours
  SIZE: 0.27,             // size of each while apart
  REACH: 0.75,            // how close counts as overlapping: 1 is just touching
  MERGE_S: 1,             // overlapping this long joins them
  SPLIT_NOTE_S: 2,        // a note held this long splits them
  SPLIT_LOUDNESS: 0.15,   // quieter than this doesn't count towards it (0 to 1)
  NOTE_GAP_S: 0.15,       // a break shorter than this doesn't end the note
  PUSH: 0.18,             // how far each is pushed aside after a split
  SETTLE_S: 4,            // the push fades over this long, and they can't rejoin meanwhile
};

// Sound: the screen is divided into a grid, and a note plays while the middle of
// the blob is inside one of these zones. Columns and rows count from 0, from the
// top left; [first, last]. "key" records a phrase for the zone. Until there is one,
// it plays a note from C major pentatonic, octave 2.
export const GRID = { columns: 5, rows: 4 };
export const ZONES = [
  { name: "top", key: "1",    note: "G2", hz: 98.0,  columns: [2, 2], rows: [0, 0] },
  { name: "left", key: "4",   note: "D2", hz: 73.42, columns: [0, 0], rows: [1, 2] },
  { name: "right", key: "2",  note: "E2", hz: 82.41, columns: [4, 4], rows: [1, 2] },
  { name: "bottom", key: "3", note: "C2", hz: 65.41, columns: [2, 2], rows: [3, 3] },
];
export const SOUND = {
  WAVE: "sawtooth",
  ATTACK_S: 0.2,   // fade in, seconds
  RELEASE_S: 0.6,  // fade out, seconds
  LEVEL: 0.25,     // loudness of a note, 0 to 1
  PHRASE_LEVEL: 0.9, // loudness of a recorded phrase
  EDGE: 0.01,      // how far past a zone's edge ends its note, as a share of the screen
};

// The flute: which input to listen to, and how to read notes from it.
export const MIC = {
  DEVICE: "IN 01-02",  // part of the input's name (Behringer UMC 1820, inputs 1 and 2)
  CHANNEL: 1,          // 1 is the first of that pair, 2 the second
  MIN_HZ: 230,         // just under the flute's lowest note
  MAX_HZ: 2400,        // just over its highest
  HIGHPASS_HZ: 200,    // sound below this is filtered out
  MIN_LEVEL: 0.008,    // quieter than this counts as silence
  CONFIDENCE: 0.8,     // 0 to 1: raise to reject uncertain notes
  HOLD: 3,             // readings in a row before a note counts
  EVERY_MS: 30,        // time between pitch readings
  LEVEL_SAMPLES: 1024, // loudness is measured over this much (about 20 ms)
};

// Recorded phrases
export const PHRASE = {
  MAX_S: 20,      // a recording stops by itself after this long
  MIN_S: 0.3,     // anything shorter is thrown away
  QUIET: 0.01,    // quieter than this is cut from both ends
  PAD_S: 0.05,    // a little kept either side
  FADE_S: 0.01,   // fade at each end, so the loop doesn't click
  PEAK: 0.8,      // the loudest point is raised or lowered to this
  MAX_BOOST: 10,  // but never made more than this many times louder
};

// How the flute's loudness changes the blob: sharper, bigger.
export const LOUDNESS = {
  QUIET_DB: -40,    // at or below this the blob is left as it was
  LOUD_DB: -14,     // at or above this: fully sharp and fully grown (lower = more sensitive)
  RISE_MS: 25,      // how quickly it follows the sound up
  FALL_MS: 140,     // and down
  EDGE: 0.7,        // size of the sharp shape, as a share of the blurred blob's radius
  SIZE_BOOST: 0.6,  // how much bigger at full loudness (0.6 is 60% bigger)
};

// Rings of colour that move out from the middle, tracing how the sound changes.
// The hue the phones choose is the starting point.
export const RINGS = {
  TRAIL_S: 1.2,     // seconds a change takes to travel from the middle to the edge
  AVERAGE_MS: 250,  // a change is the difference from the average over about this long
  HUE_SPREAD: 70,   // degrees of hue between middle and edge when loud
  HUE_RIPPLE: 140,  // how far a change in loudness turns the hue, in degrees
  LIGHT_SWING: 60,  // how far it brightens or darkens
};

// The conductive thread, played from an ESP32 plugged into the laptop.
export const THREAD = {
  USB_VENDORS: [0x1a86, 0x10c4], // the USB chips on ESP32 boards (CH9102/CH340, CP2102)
  BAUD: 115200,
  // E minor pentatonic over two octaves, E3 to E5, lowest first (MIDI numbers)
  NOTES: [52, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76],
  START: 3,        // the fall (%) at which the lowest note starts
  STOP: 2,         // and below which it stops
  FULL: 50,        // the top of the range: where the highest note's band ends
  // A hand coming closer changes the reading faster and faster, so higher notes get
  // wider bands. This is the lowest band's width in %: smaller leaves more room for
  // the high notes. At 4.27 all the bands would be equal.
  FIRST_BAND: 2,
  HYSTERESIS: 0.2, // how far past a band before the note changes, as a share of it
  SMOOTH: 5,       // readings looked at, to ignore odd ones
  LOST_MS: 500,    // stop the note if readings stop for this long
  WAVE: "triangle",
  LEVEL: 0.3,
  ATTACK_S: 0.03,
  RELEASE_S: 0.25,
  GLIDE_S: 0.015,  // slide between notes
};

export const SETTINGS = {
  // Raise this by one and publish to give the screen a new QR code. Everyone then
  // has to scan again.
  ROUND: 2,

  // Degrees of tilt that reach full effect, either way from flat.
  ROLL_RANGE: 60,
  PITCH_RANGE: 45,

  // The blob with everything at rest
  SIZE: 0.38,        // radius of the joined blob, as a share of the screen's short side
  SOFTNESS: 0.36,    // Gaussian blur: bigger is hazier, smaller is more solid
  LIGHTNESS: 50,
  SHINE: 0.55,       // highlight that makes it look round, 0 to 1

  // How far each job can change it. 1 means from half to double.
  TRAVEL: 0.75,        // share of the screen the centre can cover
  SIZE_SWING: 0.7,
  STRETCH_SWING: 0.8,

  // It grows a little with each person, so you can see someone arrive.
  GROWTH_PER_PERSON: 0.05,
  MAX_GROWTH: 0.6,

  SPRING: 60,        // movement: bigger is snappier
  DAMPING: 10,       // bigger settles sooner, smaller wobbles more
  GLIDE_MS: 150,     // smoothing of colour, size, stretch and softness

  MAX_PEOPLE: 60,
  REMEMBER_MS: 10 * 60 * 1000, // someone who drops out gets the same job back

  SEND_EVERY_MS: 100,     // fastest each phone sends (many phones share the relay)
  SEND_CHANGE: 1,         // degrees of change worth sending
  KEEP_ALIVE_MS: 1000,    // phones send this often even when still
  QR_BIG_UNTIL: 10,       // the large QR code stays up until this many are joined
  SCREEN_REPORT_MS: 2000, // the screen repeats who has which job this often
  SILENT_MS: 6000,        // a phone not heard for this long has left

  // The relay that carries messages between phones and laptop. Free and public.
  BROKER: "wss://broker.hivemq.com:8884/mqtt",
  TOPIC_ROOT: "playfulsystems/",
};

export const isChannel = (text) => /^[a-z0-9]{4,20}$/.test(text);
export const isId = (text) => /^[a-z0-9]{8}$/.test(text);

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes
export const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => LETTERS[n % LETTERS.length]).join("");
