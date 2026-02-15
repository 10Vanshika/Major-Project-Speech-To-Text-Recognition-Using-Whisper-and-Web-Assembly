const TARGET_SAMPLE_RATE = 16000

/**
 * Decode an audio file (wav/mp3/m4a/etc) to 16kHz mono Float32Array.
 */
export async function decodeAudioFile(file: File): Promise<Float32Array> {
  const arrayBuffer = await file.arrayBuffer()
  const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE })
  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
    return extractMonoPCM(audioBuffer)
  } finally {
    await audioCtx.close()
  }
}

/**
 * Decode an ArrayBuffer of audio data to 16kHz mono Float32Array.
 */
export async function decodeAudioBuffer(buffer: ArrayBuffer): Promise<Float32Array> {
  const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE })
  try {
    const audioBuffer = await audioCtx.decodeAudioData(buffer)
    return extractMonoPCM(audioBuffer)
  } finally {
    await audioCtx.close()
  }
}

/**
 * Extract mono PCM from AudioBuffer, downmixing if stereo.
 */
function extractMonoPCM(audioBuffer: AudioBuffer): Float32Array {
  if (audioBuffer.numberOfChannels === 1) {
    return new Float32Array(audioBuffer.getChannelData(0))
  }
  // Downmix to mono by averaging all channels
  const length = audioBuffer.length
  const mono = new Float32Array(length)
  const numChannels = audioBuffer.numberOfChannels
  for (let ch = 0; ch < numChannels; ch++) {
    const channelData = audioBuffer.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i] / numChannels
    }
  }
  return mono
}

/**
 * Resample Float32Array from source sample rate to 16kHz using linear interpolation.
 */
export function resampleTo16k(samples: Float32Array, sourceSampleRate: number): Float32Array {
  if (sourceSampleRate === TARGET_SAMPLE_RATE) {
    return samples
  }
  const ratio = sourceSampleRate / TARGET_SAMPLE_RATE
  const outputLength = Math.round(samples.length / ratio)
  const output = new Float32Array(outputLength)
  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio
    const low = Math.floor(srcIndex)
    const high = Math.min(low + 1, samples.length - 1)
    const frac = srcIndex - low
    output[i] = samples[low] * (1 - frac) + samples[high] * frac
  }
  return output
}
