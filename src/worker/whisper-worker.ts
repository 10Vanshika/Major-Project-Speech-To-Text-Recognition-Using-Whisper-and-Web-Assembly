/**
 * Web Worker for Whisper speech-to-text inference.
 *
 * Uses @huggingface/transformers (ONNX Runtime) for real transcription.
 * Models are automatically downloaded and cached by the library.
 *
 * Architecture:
 * - Main thread sends audio as Float32Array at 16kHz
 * - Worker runs Whisper inference via transformers.js pipeline
 * - Results are sent back as final messages with text and segments
 */

/// <reference lib="webworker" />

import { pipeline, env, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'

// Route model fetches through the Vite caching proxy
env.remoteHost = self.location.origin + '/hf-proxy/'
import type { WorkerInMessage, WorkerOutMessage, TranscriptSegment } from '@/types'

declare const self: DedicatedWorkerGlobalScope

// ─── State ──────────────────────────────────────────────────────────

let transcriber: AutomaticSpeechRecognitionPipeline | null = null
let isProcessing = false
let currentModelId = ''
let transcribeCallCount = 0

// ─── Post message helper ────────────────────────────────────────────

function post(msg: WorkerOutMessage) {
  self.postMessage(msg)
}

// ─── Model ID to HuggingFace model mapping ──────────────────────────

function getHFModelId(modelId: string): string {
  const mapping: Record<string, string> = {
    'tiny': 'onnx-community/whisper-tiny',
    'tiny.en': 'onnx-community/whisper-tiny.en',
    'base': 'onnx-community/whisper-base',
    'base.en': 'onnx-community/whisper-base.en',
    'small': 'onnx-community/whisper-small',
    'small.en': 'onnx-community/whisper-small.en',
  }
  return mapping[modelId] || 'onnx-community/whisper-tiny.en'
}

// ─── Message Handler ────────────────────────────────────────────────

console.log('[STT:Worker] Worker script loaded')

self.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data
  console.log('[STT:Worker] Received: type=%s', msg.type)

  switch (msg.type) {
    case 'init':
      await handleInit(msg)
      break
    case 'transcribe':
      await handleTranscribe(msg)
      break
    case 'abort':
      handleAbort()
      break
  }
}

async function handleInit(msg: Extract<WorkerInMessage, { type: 'init' }>) {
  try {
    const hfModelId = getHFModelId(msg.modelId)
    console.log('[STT:Worker] Init: modelId=%s -> hfModel=%s', msg.modelId, hfModelId)
    post({ type: 'status', state: 'loading', detail: `Loading ${msg.modelId}...` })

    // Create the ASR pipeline - this downloads the ONNX model on first use
    // and caches it in the browser's Cache API
    transcriber = await pipeline('automatic-speech-recognition', hfModelId, {
      dtype: 'q8',  // Use quantized model for speed
      device: 'wasm',
      progress_callback: (progress: { status: string; progress?: number; loaded?: number; total?: number }) => {
        console.log('[STT:Worker] Progress:', progress.status, progress.progress)
        if (progress.status === 'progress' && progress.progress !== undefined) {
          post({
            type: 'progress',
            loaded: Math.floor(progress.progress),
            total: 100,
          })
        }
        if (progress.status === 'ready') {
          post({ type: 'progress', loaded: 100, total: 100 })
        }
      },
    })

    currentModelId = msg.modelId
    transcribeCallCount = 0
    console.log('[STT:Worker] Model loaded: %s', hfModelId)
    post({ type: 'status', state: 'ready', detail: `Model ${msg.modelId} loaded` })
  } catch (err) {
    console.error('[STT:Worker] Init failed:', err)
    post({
      type: 'status',
      state: 'error',
      detail: err instanceof Error ? err.message : 'Failed to load model',
    })
  }
}

async function handleTranscribe(msg: Extract<WorkerInMessage, { type: 'transcribe' }>) {
  if (!transcriber) {
    post({ type: 'status', state: 'error', detail: 'Model not loaded' })
    return
  }

  if (isProcessing) {
    console.log('[STT:Worker] Busy, skipping')
    return
  }

  isProcessing = true
  transcribeCallCount++

  const pcm = msg.pcm_f32
  const durationSec = pcm.length / 16000
  console.log('[STT:Worker] Transcribe #%d: %d samples (%.1fs)', transcribeCallCount, pcm.length, durationSec)

  // Skip very short audio
  if (pcm.length < 1600) { // < 0.1s
    isProcessing = false
    return
  }

  post({ type: 'partial', text: '...' })

  try {
    // Run Whisper inference
    // For .en models, don't pass language/task (they only support English transcription)
    const isEnglishOnly = currentModelId.endsWith('.en')
    const result = await transcriber(pcm, {
      ...(isEnglishOnly ? {} : { language: 'en', task: 'transcribe' }),
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
    })

    console.log('[STT:Worker] Result:', JSON.stringify(result).slice(0, 200))

    // Extract text and segments from result
    let text = ''
    const segments: TranscriptSegment[] = []

    if (result && typeof result === 'object') {
      const r = result as { text?: string; chunks?: Array<{ text: string; timestamp: [number, number | null] }> }
      text = r.text?.trim() || ''

      if (r.chunks) {
        for (let i = 0; i < r.chunks.length; i++) {
          const chunk = r.chunks[i]
          segments.push({
            id: i,
            text: chunk.text,
            t0: (chunk.timestamp[0] || 0) * 1000,
            t1: (chunk.timestamp[1] || 0) * 1000,
          })
        }
      }
    }

    if (text) {
      post({ type: 'final', text: ' ' + text, segments })
    } else {
      post({ type: 'final', text: '', segments: [] })
    }
  } catch (err) {
    console.error('[STT:Worker] Transcribe error:', err)
    post({
      type: 'status',
      state: 'error',
      detail: err instanceof Error ? err.message : 'Transcription failed',
    })
  } finally {
    isProcessing = false
    post({ type: 'status', state: 'ready' })
  }
}

function handleAbort() {
  isProcessing = false
  transcribeCallCount = 0
  post({ type: 'status', state: 'ready', detail: 'Aborted' })
}
