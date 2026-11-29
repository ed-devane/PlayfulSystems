// The notes. One saw wave per zone runs all the time, silent until its zone is
// entered, then faded in and out.

import { SOUND, ZONES } from "./config.js";

export function createSound() {
  let context = null;
  const volumes = new Map(); // zone name -> its volume control
  let playing = null;

  // Fades from wherever the volume is now, so a half-finished fade doesn't click.
  function fade(name, level, seconds) {
    const volume = volumes.get(name)?.gain;
    if (!volume) return;
    const now = context.currentTime;
    const from = volume.value;
    volume.cancelScheduledValues(now);
    volume.setValueAtTime(from, now);
    volume.linearRampToValueAtTime(level, now + seconds);
  }

  function build() {
    context = new AudioContext();
    for (const zone of ZONES) {
      const wave = new OscillatorNode(context, { type: SOUND.WAVE, frequency: zone.hz });
      const volume = new GainNode(context, { gain: 0 });
      wave.connect(volume).connect(context.destination);
      wave.start();
      volumes.set(zone.name, volume);
    }
  }

  return {
    // Browsers only allow sound after a click or key press on the page.
    unlock() {
      try {
        if (!context) build();
        context.resume().catch((error) => console.warn("Sound could not start:", error.message));
      } catch (error) {
        console.error("Sound is not available:", error.message);
      }
    },
    ready: () => context?.state === "running",
    // name: the zone the blob is in, or null for silence.
    play(name) {
      if (!this.ready() || name === playing) return;
      if (playing) fade(playing, 0, SOUND.RELEASE_S);
      if (name) fade(name, SOUND.LEVEL, SOUND.ATTACK_S);
      playing = name;
    },
    levels: () => Object.fromEntries([...volumes].map(([name, node]) => [name, node.gain.value])),
  };
}
