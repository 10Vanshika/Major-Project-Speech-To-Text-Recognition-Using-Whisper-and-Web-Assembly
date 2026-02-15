/**
 * Simple energy-based Voice Activity Detector.
 * Computes RMS energy and compares against a threshold.
 */
export class EnergyVAD {
  private threshold: number
  private hangoverMs: number
  private lastVoiceTime: number
  private _isSpeaking: boolean

  constructor(threshold = 0.01, hangoverMs = 300) {
    this.threshold = threshold
    this.hangoverMs = hangoverMs
    this.lastVoiceTime = 0
    this._isSpeaking = false
  }

  get isSpeaking(): boolean {
    return this._isSpeaking
  }

  setThreshold(threshold: number) {
    this.threshold = threshold
  }

  private _logCount = 0

  /**
   * Process a frame of audio and return whether voice is detected.
   */
  process(pcm: Float32Array, tsMs: number): boolean {
    const energy = computeRMS(pcm)
    this._logCount++
    if (this._logCount % 100 === 1) {
      console.log('[STT:VAD] frame #%d energy=%.6f threshold=%.6f speaking=%s', this._logCount, energy, this.threshold, this._isSpeaking)
    }
    if (energy > this.threshold) {
      this.lastVoiceTime = tsMs
      this._isSpeaking = true
      return true
    }
    // Hangover: keep speaking state for a bit after voice stops
    if (this._isSpeaking && tsMs - this.lastVoiceTime < this.hangoverMs) {
      return true
    }
    this._isSpeaking = false
    return false
  }

  reset() {
    this.lastVoiceTime = 0
    this._isSpeaking = false
  }
}

function computeRMS(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i]
  }
  return Math.sqrt(sum / samples.length)
}

/**
 * Compute the RMS energy level (0-1 scale, clamped) for visualization.
 */
export function computeAudioLevel(pcm: Float32Array): number {
  const rms = computeRMS(pcm)
  // Scale and clamp to 0-1 range for meter display
  return Math.min(1, rms * 10)
}
