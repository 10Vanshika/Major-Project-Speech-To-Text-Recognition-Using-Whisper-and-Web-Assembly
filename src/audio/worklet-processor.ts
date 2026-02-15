/**
 * AudioWorkletProcessor that emits raw PCM frames to the main thread.
 * Registers as 'pcm-capture-processor'.
 * Emits ~20ms frames at the AudioContext sample rate.
 */
class PCMCaptureProcessor extends AudioWorkletProcessor {
  private buffer: Float32Array
  private bufferOffset: number
  private readonly frameSize: number

  constructor() {
    super()
    // ~20ms frame at 48kHz = 960 samples; at 44.1kHz = 882 samples
    this.frameSize = Math.round(sampleRate * 0.02)
    this.buffer = new Float32Array(this.frameSize)
    this.bufferOffset = 0
  }

  process(inputs: Float32Array[][]): boolean {
    const input = inputs[0]
    if (!input || input.length === 0) return true

    const channelData = input[0]
    if (!channelData) return true

    let offset = 0
    while (offset < channelData.length) {
      const remaining = this.frameSize - this.bufferOffset
      const toCopy = Math.min(remaining, channelData.length - offset)
      this.buffer.set(channelData.subarray(offset, offset + toCopy), this.bufferOffset)
      this.bufferOffset += toCopy
      offset += toCopy

      if (this.bufferOffset >= this.frameSize) {
        // Send completed frame
        const frame = this.buffer.slice()
        this.port.postMessage(
          {
            type: 'frame',
            pcm_f32: frame,
            sample_rate_hz: sampleRate,
            ts_ms: (currentTime * 1000) | 0,
          },
          [frame.buffer],
        )
        this.bufferOffset = 0
      }
    }

    return true
  }
}

registerProcessor('pcm-capture-processor', PCMCaptureProcessor)
