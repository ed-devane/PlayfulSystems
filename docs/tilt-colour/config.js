// All the settings in one place. The laptop page and the phone page share them.

export const SETTINGS = {
  // Rolling this many degrees left of flat is one end of the colour wheel (and the
  // left of the screen), and the same to the right is the other end. Smaller means
  // less wrist movement.
  ROLL_RANGE: 80,
  // Tipping this many degrees away from you or towards you reaches the top or
  // bottom of the screen.
  PITCH_RANGE: 45,

  SATURATION: 100, // colour strength, 0 to 100
  LIGHTNESS: 50,   // 50 is the purest colour

  // The blob
  BLOB_SIZE: 0.48,     // radius to where it vanishes, as a share of the screen's short side
  BLOB_SOFTNESS: 0.36, // Gaussian blur: bigger is hazier, smaller is more solid
  BLOB_TRAVEL: 0.78,   // how much of the screen its centre can cover, 0 to 1
  SHINE: 0.55,         // strength of the highlight that makes it look round, 0 to 1

  // How it moves
  SPRING: 60,          // pull towards where the phone points: bigger is snappier
  DAMPING: 10,         // bigger settles sooner, smaller wobbles more
  STRETCH: 0.3,        // how much speed stretches it
  MAX_STRETCH: 0.45,
  GLIDE_MS: 120,       // smoothing of colour changes

  // The phone
  SEND_EVERY_MS: 50,      // fastest the phone sends its tilt
  SEND_CHANGE: 0.5,       // degrees of change worth sending
  KEEP_ALIVE_MS: 1000,    // the phone sends this often even when still
  SCREEN_REPORT_MS: 2000, // the screen says "I'm here" this often
  SILENT_MS: 6000,        // nothing heard for this long means it has gone

  // The relay that carries messages between phone and laptop. Free and public.
  BROKER: "wss://broker.hivemq.com:8884/mqtt",
  TOPIC_ROOT: "playfulsystems/",
};

export const isChannel = (text) => /^[a-z0-9]{4,20}$/.test(text);
