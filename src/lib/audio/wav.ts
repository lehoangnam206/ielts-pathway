/**
 * Browser-only: turns a MediaRecorder recording (webm/opus, mp4…) into 16 kHz mono 16-bit PCM WAV,
 * the format every audio-capable AI model accepts. 16 kHz keeps speech intelligible while a
 * 2-minute answer stays under ~3.9 MB.
 */
export const WAV_SAMPLE_RATE = 16_000;

export async function recordingToWav(blob: Blob, maxSeconds = 120): Promise<{ wav: Blob; seconds: number }> {
  const AudioCtx: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  } finally {
    void ctx.close();
  }

  const seconds = Math.min(decoded.duration, maxSeconds);
  const length = Math.max(1, Math.ceil(seconds * WAV_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, length, WAV_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded; // multi-channel input is mixed down to the mono destination
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  return { wav: encodeWav(rendered.getChannelData(0), WAV_SAMPLE_RATE), seconds };
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
