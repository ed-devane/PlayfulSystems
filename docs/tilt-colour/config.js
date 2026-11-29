// All the settings in one place. The laptop page and the phone page share them.

export const SETTINGS = {
  // Rolling this many degrees left of flat is one end of the colour wheel, and
  // the same to the right is the other end. Smaller means less wrist movement.
  ROLL_RANGE: 80,

  SATURATION: 100, // colour strength, 0 to 100
  LIGHTNESS: 50,   // 50 is the purest colour

  GLIDE_MS: 120,   // smoothing on the screen: bigger is smoother but slower

  SEND_EVERY_MS: 50,      // fastest the phone sends its angle
  SEND_CHANGE: 0.5,       // degrees of change worth sending
  KEEP_ALIVE_MS: 1000,    // the phone sends this often even when still
  SCREEN_REPORT_MS: 2000, // the screen says "I'm here" this often
  SILENT_MS: 6000,        // nothing heard for this long means it has gone

  // The relay that carries messages between phone and laptop. Free and public.
  BROKER: "wss://broker.hivemq.com:8884/mqtt",
  TOPIC_ROOT: "playfulsystems/",
};

export const isChannel = (text) => /^[a-z0-9]{4,20}$/.test(text);
