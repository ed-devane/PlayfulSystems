// Listens to one channel of the audio interface and reports the note.

import { MIC } from "./config.js";
import { createNoteTracker, detectPitch, loudness } from "./pitch.js";

// Left alone, the browser "cleans up" input for speech, which spoils music.
const RAW = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
  channelCount: { ideal: 2 },
};

// Opens the input whose name contains MIC.DEVICE, or the usual one if none does.
async function openInput() {
  let stream = await navigator.mediaDevices.getUserMedia({ audio: RAW });
  // Names are only listed once permission has been given.
  const inputs = await navigator.mediaDevices.enumerateDevices();
  const wanted = inputs.find((device) => device.kind === "audioinput"
    && !["default", "communications"].includes(device.deviceId)
    && device.label.includes(MIC.DEVICE));
  if (!wanted) return { stream, found: false };
  stream.getTracks().forEach((track) => track.stop());
  stream = await navigator.mediaDevices.getUserMedia(
    { audio: { ...RAW, deviceId: { exact: wanted.deviceId } } });
  return { stream, found: true };
}

export async function openMic() {
  const { stream, found } = await openInput();
  const context = new AudioContext();
  await context.resume();
  const source = context.createMediaStreamSource(stream);
  const channels = context.createChannelSplitter(2);
  // Takes out rumble, and most of the low notes this page plays itself.
  const highpass = new BiquadFilterNode(context, { type: "highpass", frequency: MIC.HIGHPASS_HZ });
  const analyser = new AnalyserNode(context, { fftSize: context.sampleRate > 50000 ? 8192 : 4096 });
  source.connect(channels);
  channels.connect(highpass, MIC.CHANNEL - 1);
  highpass.connect(analyser);

  const samples = new Float32Array(analyser.fftSize);
  const track = createNoteTracker(MIC.HOLD);
  const input = stream.getAudioTracks()[0];
  console.log("Microphone:", input.label, "channel", MIC.CHANNEL, context.sampleRate, "Hz");
  let latest = { midi: null, hz: null };

  return {
    name: input.label,
    found,
    working: () => input.readyState === "live",
    // Starts recording the flute's channel, unfiltered. Call stop() for the result.
    record() {
      const output = new MediaStreamAudioDestinationNode(context, { channelCount: 1 });
      channels.connect(output, MIC.CHANNEL - 1);
      const recorder = new MediaRecorder(output.stream, { audioBitsPerSecond: 256000 });
      const parts = [];
      recorder.ondataavailable = (event) => parts.push(event.data);
      recorder.start();
      return {
        async stop() {
          await new Promise((resolve) => {
            recorder.onstop = resolve;
            recorder.stop();
          });
          channels.disconnect(output, MIC.CHANNEL - 1);
          const file = await new Blob(parts, { type: recorder.mimeType }).arrayBuffer();
          const sound = await context.decodeAudioData(file);
          return { samples: sound.getChannelData(0), sampleRate: sound.sampleRate };
        },
      };
    },
    // Call every frame. The loudness is fresh each time; the note is worked out at
    // most every MIC.EVERY_MS.
    read(time) {
      analyser.getFloatTimeDomainData(samples);
      const level = loudness(samples.subarray(samples.length - MIC.LEVEL_SAMPLES));
      if (time - (latest.time ?? -Infinity) < MIC.EVERY_MS) return { ...latest, level };
      const reading = detectPitch(samples, context.sampleRate, MIC);
      const midi = track(reading.midi);
      // Keep the pitch shown in step with the steadied note.
      const hz = reading.midi === midi ? reading.hz : latest.midi === midi ? latest.hz : null;
      latest = { time, midi, hz };
      return { ...latest, level };
    },
    close() {
      stream.getTracks().forEach((each) => each.stop());
      context.close();
    },
  };
}
