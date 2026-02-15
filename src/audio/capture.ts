/**
 * Audio capture using MediaRecorder API.
 *
 * This approach matches the whisper.cpp WASM examples (stream.wasm):
 * - MediaRecorder captures compressed audio chunks at regular intervals
 * - Chunks are decoded to 16kHz Float32Array via OfflineAudioContext
 * - Decoded PCM is fed to the whisper worker for transcription
 *
 * An AnalyserNode provides real-time audio level for the meter UI.
 */

const SAMPLE_RATE = 16000

export interface StreamCaptureOptions {
  /** How often to decode and feed audio (ms). Default 5000 (matches stream.wasm). */
  intervalMs?: number
  /** Callback with decoded 16kHz mono PCM ready for whisper. */
  onAudioReady: (pcm: Float32Array) => void
  /** Audio level 0-1 for meter UI. */
  onLevel: (level: number) => void
  /** Error callback. */
  onError: (error: Error) => void
}

export class StreamCapture {
  private mediaRecorder: MediaRecorder | null = null
  private mediaStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private analyserNode: AnalyserNode | null = null
  private sourceNode: MediaStreamAudioSourceNode | null = null
  private chunks: Blob[] = []
  private _isCapturing = false
  private levelInterval: ReturnType<typeof setInterval> | null = null
  private mimeType = 'audio/webm'
  private lastDecodedSamples = 0 // Track how many samples were already sent

  private onAudioReady: (pcm: Float32Array) => void
  private onLevel: (level: number) => void
  private onError: (error: Error) => void
  private intervalMs: number

  constructor(options: StreamCaptureOptions) {
    this.onAudioReady = options.onAudioReady
    this.onLevel = options.onLevel
    this.onError = options.onError
    this.intervalMs = options.intervalMs ?? 5000
  }

  get isCapturing(): boolean {
    return this._isCapturing
  }

  async start(): Promise<void> {
    if (this._isCapturing) {
      console.log('[STT:Capture] Already capturing, ignoring start()')
      return
    }

    console.log('[STT:Capture] Requesting microphone access...')
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      const track = this.mediaStream.getAudioTracks()[0]
      console.log('[STT:Capture] Mic granted. Track:', track?.getSettings())
    } catch (err) {
      console.error('[STT:Capture] Mic denied:', err)
      throw new Error('Microphone access denied. Please allow microphone access in your browser settings.')
    }

    // AnalyserNode at native sample rate for real-time audio level meter
    this.audioContext = new AudioContext()
    this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream)
    this.analyserNode = this.audioContext.createAnalyser()
    this.analyserNode.fftSize = 256
    this.sourceNode.connect(this.analyserNode)
    console.log('[STT:Capture] AnalyserNode ready. sampleRate=%d', this.audioContext.sampleRate)

    // Poll audio level every 50ms for the meter
    const dataArray = new Float32Array(this.analyserNode.fftSize)
    this.levelInterval = setInterval(() => {
      if (!this.analyserNode) return
      this.analyserNode.getFloatTimeDomainData(dataArray)
      let sum = 0
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i] * dataArray[i]
      }
      const rms = Math.sqrt(sum / dataArray.length)
      this.onLevel(Math.min(1, rms * 10))
    }, 50)

    // MediaRecorder with timeslice (like stream.wasm's `mediaRecorder.start(kIntervalAudio_ms)`)
    this.chunks = []
    this.mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm'

    this.mediaRecorder = new MediaRecorder(this.mediaStream, { mimeType: this.mimeType })
    let chunkCount = 0

    this.mediaRecorder.ondataavailable = async (e) => {
      if (e.data.size === 0) return
      this.chunks.push(e.data)
      chunkCount++
      console.log('[STT:Capture] ondataavailable #%d, size=%d bytes, total chunks=%d', chunkCount, e.data.size, this.chunks.length)

      // Decode all accumulated chunks to 16kHz PCM (same approach as stream.wasm)
      try {
        const blob = new Blob(this.chunks, { type: this.mimeType })
        const arrayBuffer = await blob.arrayBuffer()

        // Use AudioContext at 16kHz for decoding (not for live mic capture)
        // This matches whisper.cpp: `new AudioContext({ sampleRate: 16000 })`
        const decodeCtx = new AudioContext({ sampleRate: SAMPLE_RATE })
        const audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer)

        // Render through OfflineAudioContext to get Float32Array (like whisper.cpp)
        const offlineCtx = new OfflineAudioContext(
          audioBuffer.numberOfChannels,
          audioBuffer.length,
          audioBuffer.sampleRate,
        )
        const source = offlineCtx.createBufferSource()
        source.buffer = audioBuffer
        source.connect(offlineCtx.destination)
        source.start(0)
        const rendered = await offlineCtx.startRendering()
        await decodeCtx.close()

        // Extract mono PCM at 16kHz
        const pcm = rendered.getChannelData(0)

        // Only send NEW audio (delta since last decode)
        // This matches stream.wasm where g_pcmf32 is cleared after reading
        if (pcm.length > this.lastDecodedSamples) {
          const newSamples = pcm.length - this.lastDecodedSamples
          const newAudio = new Float32Array(newSamples)
          // Copy only the new portion from the decoded buffer
          for (let i = 0; i < newSamples; i++) {
            newAudio[i] = pcm[this.lastDecodedSamples + i]
          }
          this.lastDecodedSamples = pcm.length

          console.log(
            '[STT:Capture] New audio: %d samples (%.1fs), total decoded: %d (%.1fs)',
            newSamples,
            newSamples / SAMPLE_RATE,
            pcm.length,
            pcm.length / SAMPLE_RATE,
          )

          this.onAudioReady(newAudio)
        }
      } catch (err) {
        console.error('[STT:Capture] Failed to decode audio chunk:', err)
        this.onError(err instanceof Error ? err : new Error('Audio decode failed'))
      }
    }

    this.mediaRecorder.onerror = (e) => {
      console.error('[STT:Capture] MediaRecorder error:', e)
      this.onError(new Error('MediaRecorder error'))
    }

    // Start with timeslice - fires ondataavailable every intervalMs
    this.mediaRecorder.start(this.intervalMs)
    this._isCapturing = true
    console.log('[STT:Capture] Started. intervalMs=%d, mimeType=%s', this.intervalMs, this.mimeType)
  }

  async stop(): Promise<void> {
    console.log('[STT:Capture] Stopping...')
    this._isCapturing = false

    if (this.levelInterval) {
      clearInterval(this.levelInterval)
      this.levelInterval = null
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop()
    }
    this.mediaRecorder = null
    if (this.analyserNode) {
      this.analyserNode.disconnect()
      this.analyserNode = null
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect()
      this.sourceNode = null
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop())
      this.mediaStream = null
    }
    if (this.audioContext) {
      await this.audioContext.close()
      this.audioContext = null
    }
    this.chunks = []
    this.lastDecodedSamples = 0
    console.log('[STT:Capture] Stopped.')
  }
}

/**
 * Simple clip recorder using MediaRecorder for batch transcription.
 * Records audio, returns a Blob when stopped.
 */
export class ClipRecorder {
  private mediaRecorder: MediaRecorder | null = null
  private chunks: Blob[] = []
  private mediaStream: MediaStream | null = null
  private _isRecording = false

  get isRecording(): boolean {
    return this._isRecording
  }

  async start(): Promise<void> {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    })
    this.chunks = []
    this.mediaRecorder = new MediaRecorder(this.mediaStream, {
      mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm',
    })
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data)
    }
    this.mediaRecorder.start(100)
    this._isRecording = true
  }

  async stop(): Promise<Blob> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder) {
        resolve(new Blob())
        return
      }
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: 'audio/webm' })
        this._isRecording = false
        if (this.mediaStream) {
          this.mediaStream.getTracks().forEach((t) => t.stop())
          this.mediaStream = null
        }
        resolve(blob)
      }
      this.mediaRecorder.stop()
    })
  }
}
