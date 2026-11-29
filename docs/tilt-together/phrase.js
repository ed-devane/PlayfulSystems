// Tidies a recording into a phrase that can loop: cuts the silence from both
// ends, brings it up to a good level, and fades the edges so it doesn't click.

// samples: the recording. Returns the tidied copy, or null if there's too little.
export function tidyPhrase(samples, sampleRate, { QUIET, MIN_S, PAD_S, FADE_S, PEAK, MAX_BOOST }) {
  const block = Math.round(sampleRate / 100); // listen in blocks of 10 ms
  let first = -1, last = -1;
  for (let start = 0; start < samples.length; start += block) {
    const part = samples.subarray(start, start + block);
    if (Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length) < QUIET) continue;
    if (first < 0) first = start;
    last = start + part.length;
  }
  if (first < 0 || (last - first) / sampleRate < MIN_S) return null;

  const pad = Math.round(PAD_S * sampleRate);
  const phrase = samples.slice(Math.max(0, first - pad), Math.min(samples.length, last + pad));
  const peak = phrase.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  const gain = Math.min(MAX_BOOST, PEAK / peak);
  const fade = Math.min(Math.round(FADE_S * sampleRate), phrase.length >> 1);
  for (let i = 0; i < phrase.length; i++) {
    phrase[i] *= gain * Math.min(1, i / fade, (phrase.length - 1 - i) / fade);
  }
  return phrase;
}
