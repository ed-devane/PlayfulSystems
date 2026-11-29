// The sound of each zone: its recorded phrase, looping, or a saw wave note if
// nothing has been recorded. It fades in when entered and out when left.

import { SOUND, THREAD, ZONES } from "./config.js";

export function createSound() {
  let context = null;
  const phrases = new Map(); // zone name -> recording
  const voices = new Map(); // what is sounding now: zone name -> { source, volume }

  let lead = null;    // the thread's instrument: { wave, volume }
  let leadNote = null;

  // Fades from wherever the volume is now, so a half-finished fade doesn't click.
  function fade(volume, level, seconds) {
    const now = context.currentTime;
    const from = volume.value;
    volume.cancelScheduledValues(now);
    volume.setValueAtTime(from, now);
    volume.linearRampToValueAtTime(level, now + seconds);
  }

  function begin(name) {
    const buffer = phrases.get(name);
    const source = buffer
      ? new AudioBufferSourceNode(context, { buffer, loop: true })
      : new OscillatorNode(context,
        { type: SOUND.WAVE, frequency: ZONES.find((zone) => zone.name === name).hz });
    const volume = new GainNode(context, { gain: 0 });
    source.connect(volume).connect(context.destination);
    source.start(); // a phrase always starts from its beginning
    fade(volume.gain, buffer ? SOUND.PHRASE_LEVEL : SOUND.LEVEL, SOUND.ATTACK_S);
    return { source, volume };
  }

  function end({ source, volume }) {
    fade(volume.gain, 0, SOUND.RELEASE_S);
    source.stop(context.currentTime + SOUND.RELEASE_S + 0.05);
  }

  return {
    // Browsers only allow sound after a click or key press on the page.
    unlock() {
      try {
        context ??= new AudioContext();
        context.resume().catch((error) => console.warn("Sound could not start:", error.message));
      } catch (error) {
        console.error("Sound is not available:", error.message);
      }
    },
    ready: () => context?.state === "running",
    // names: the zones with a blob in them.
    play(names) {
      if (!this.ready()) return;
      for (const [name, voice] of voices) {
        if (names.includes(name)) continue;
        end(voice);
        voices.delete(name);
      }
      for (const name of names) if (!voices.has(name)) voices.set(name, begin(name));
    },
    setPhrase(name, samples, sampleRate) {
      const buffer = new AudioBuffer({ length: samples.length, sampleRate });
      buffer.copyToChannel(samples, 0);
      phrases.set(name, buffer);
      if (voices.has(name)) { // so the new one is heard next
        end(voices.get(name));
        voices.delete(name);
      }
    },
    hasPhrase: (name) => phrases.has(name),
    // The thread's note: a MIDI number, or null for silence.
    note(midi) {
      if (!this.ready() || midi === leadNote) return;
      const now = context.currentTime;
      if (!lead) {
        const wave = new OscillatorNode(context, { type: THREAD.WAVE });
        const volume = new GainNode(context, { gain: 0 });
        wave.connect(volume).connect(context.destination);
        wave.start();
        lead = { wave, volume };
      }
      if (midi !== null) {
        const hz = 440 * 2 ** ((midi - 69) / 12);
        // Jump to the pitch when starting from silence, slide between notes.
        if (leadNote === null) lead.wave.frequency.setValueAtTime(hz, now);
        else lead.wave.frequency.setTargetAtTime(hz, now, THREAD.GLIDE_S);
      }
      if (midi === null) fade(lead.volume.gain, 0, THREAD.RELEASE_S);
      else if (leadNote === null) fade(lead.volume.gain, THREAD.LEVEL, THREAD.ATTACK_S);
      leadNote = midi;
    },
  };
}
