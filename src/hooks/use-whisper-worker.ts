import { useCallback, useEffect, useRef } from 'react'
import { useAppStore } from '@/stores/app-store'
import type { WorkerOutMessage, TranscribeMessage, AudioFrame } from '@/types'

// Singleton worker - shared across all hook instances
let sharedWorker: Worker | null = null
let workerRefCount = 0

function getOrCreateWorker(): Worker {
  if (!sharedWorker) {
    console.log('[STT:WorkerHook] Creating singleton Web Worker...')
    sharedWorker = new Worker(new URL('../worker/whisper-worker.ts', import.meta.url), {
      type: 'module',
    })
    console.log('[STT:WorkerHook] Singleton worker created')
  }
  return sharedWorker
}

export function useWhisperWorker() {
  const workerRef = useRef<Worker | null>(null)
  const {
    setWorkerState,
    setModelLoaded,
    setModelProgress,
    setBatchResult,
    setBatchTranscribing,
    appendStreamText,
    setStreamPartial,
    addToast,
  } = useAppStore()

  useEffect(() => {
    const worker = getOrCreateWorker()
    workerRefCount++
    console.log('[STT:WorkerHook] Hook mounted, refCount=%d', workerRefCount)

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data
      console.log('[STT:WorkerHook] Received from worker:', msg.type, msg.type === 'status' ? `state=${msg.state} detail=${msg.detail}` : msg.type === 'final' ? `text="${msg.text?.slice(0, 80)}..." segments=${msg.segments?.length}` : msg.type === 'partial' ? `text="${msg.text}"` : '')
      switch (msg.type) {
        case 'status':
          setWorkerState(msg.state, msg.detail)
          if (msg.state === 'ready') setModelLoaded(true)
          if (msg.state === 'error') {
            addToast(msg.detail || 'Worker error', 'error')
            setBatchTranscribing(false)
          }
          break
        case 'progress':
          if (msg.total > 0) {
            setModelProgress(msg.loaded / msg.total)
          }
          break
        case 'partial':
          setStreamPartial(msg.text)
          break
        case 'final':
          console.log('[STT:WorkerHook] Final result: text length=%d, segments=%d', msg.text.length, msg.segments?.length || 0)
          setBatchResult(msg.text, msg.segments || [])
          setBatchTranscribing(false)
          if (msg.text.trim()) {
            appendStreamText(msg.text, msg.segments)
          }
          break
      }
    }

    worker.onerror = (err) => {
      console.error('[STT:WorkerHook] Worker error event:', err)
      setWorkerState('error', err.message)
      addToast(`Worker error: ${err.message}`, 'error')
    }

    workerRef.current = worker

    return () => {
      workerRefCount--
      console.log('[STT:WorkerHook] Hook unmounted, refCount=%d', workerRefCount)
      // Only terminate if no more consumers
      if (workerRefCount <= 0) {
        console.log('[STT:WorkerHook] Last consumer gone, terminating worker')
        worker.terminate()
        sharedWorker = null
        workerRefCount = 0
      }
      workerRef.current = null
    }
  }, [])

  const initModel = useCallback(
    (modelId: string) => {
      console.log('[STT:WorkerHook] initModel called. modelId=%s, workerExists=%s', modelId, !!workerRef.current)
      if (!workerRef.current) return
      setWorkerState('loading', 'Initializing model...')
      setModelProgress(0)
      workerRef.current.postMessage({
        type: 'init',
        modelId,
      })
    },
    [setWorkerState, setModelProgress],
  )

  const transcribe = useCallback(
    (pcm: Float32Array) => {
      console.log('[STT:WorkerHook] transcribe called. pcm.length=%d, workerExists=%s', pcm.length, !!workerRef.current)
      if (!workerRef.current) return
      setBatchTranscribing(true)
      const msg: TranscribeMessage = {
        type: 'transcribe',
        pcm_f32: pcm,
        sample_rate_hz: 16000,
      }
      workerRef.current.postMessage(msg, [pcm.buffer])
    },
    [setBatchTranscribing],
  )

  const sendAudioFrames = useCallback((frames: AudioFrame[]) => {
    if (!workerRef.current) {
      console.warn('[STT:WorkerHook] sendAudioFrames: no worker!')
      return
    }
    console.log('[STT:WorkerHook] sendAudioFrames: %d frames, total samples=%d', frames.length, frames.reduce((s, f) => s + f.pcm_f32.length, 0))
    const transferables = frames.map((f) => f.pcm_f32.buffer)
    workerRef.current.postMessage({ type: 'audio', frames }, transferables)
  }, [])

  const abort = useCallback(() => {
    if (!workerRef.current) return
    workerRef.current.postMessage({ type: 'abort' })
    setBatchTranscribing(false)
  }, [setBatchTranscribing])

  return { initModel, transcribe, sendAudioFrames, abort }
}
