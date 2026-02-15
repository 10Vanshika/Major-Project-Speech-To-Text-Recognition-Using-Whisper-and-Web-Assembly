import { create } from 'zustand'
import type { WorkerState, TranscriptSegment, AppSettings, TranscriptEntry } from '@/types'
import { DEFAULT_SETTINGS, type ModelSize } from '@/types'
import { generateId } from '@/lib/utils'
import { saveTranscript } from '@/lib/db'

interface Toast {
  id: string
  message: string
  type: 'info' | 'success' | 'error' | 'warning'
  duration?: number
}

interface AppState {
  // Worker state
  workerState: WorkerState
  workerDetail: string
  setWorkerState: (state: WorkerState, detail?: string) => void

  // Model
  modelId: string | null
  modelLoaded: boolean
  modelProgress: number
  setModelId: (id: string | null) => void
  setModelLoaded: (loaded: boolean) => void
  setModelProgress: (progress: number) => void

  // Batch transcription
  batchText: string
  batchSegments: TranscriptSegment[]
  batchProgress: number
  isBatchTranscribing: boolean
  setBatchResult: (text: string, segments: TranscriptSegment[]) => void
  setBatchProgress: (progress: number) => void
  setBatchTranscribing: (v: boolean) => void
  clearBatchResult: () => void

  // Streaming dictation
  streamText: string
  streamPartial: string
  isStreaming: boolean
  streamSegments: TranscriptSegment[]
  appendStreamText: (text: string, segments?: TranscriptSegment[]) => void
  setStreamPartial: (text: string) => void
  setIsStreaming: (v: boolean) => void
  clearStreamText: () => void

  // Settings
  settings: AppSettings
  updateSettings: (partial: Partial<AppSettings>) => void

  // Toasts
  toasts: Toast[]
  addToast: (message: string, type?: Toast['type'], duration?: number) => void
  removeToast: (id: string) => void

  // History
  saveCurrentTranscript: (mode: 'dictation' | 'batch') => Promise<void>

  // Cross-origin isolation
  isCrossOriginIsolated: boolean
}

function loadSettings(): AppSettings {
  try {
    const saved = localStorage.getItem('stt-settings')
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS }
}

export const useAppStore = create<AppState>((set, get) => ({
  // Worker
  workerState: 'idle',
  workerDetail: '',
  setWorkerState: (state, detail) => set({ workerState: state, workerDetail: detail || '' }),

  // Model
  modelId: null,
  modelLoaded: false,
  modelProgress: 0,
  setModelId: (id) => set({ modelId: id }),
  setModelLoaded: (loaded) => set({ modelLoaded: loaded }),
  setModelProgress: (progress) => set({ modelProgress: progress }),

  // Batch
  batchText: '',
  batchSegments: [],
  batchProgress: 0,
  isBatchTranscribing: false,
  setBatchResult: (text, segments) => set({ batchText: text, batchSegments: segments }),
  setBatchProgress: (progress) => set({ batchProgress: progress }),
  setBatchTranscribing: (v) => set({ isBatchTranscribing: v }),
  clearBatchResult: () => set({ batchText: '', batchSegments: [], batchProgress: 0 }),

  // Stream
  streamText: '',
  streamPartial: '',
  isStreaming: false,
  streamSegments: [],
  appendStreamText: (text, segments) =>
    set((s) => ({
      streamText: s.streamText + text,
      streamPartial: '',
      streamSegments: segments ? [...s.streamSegments, ...segments] : s.streamSegments,
    })),
  setStreamPartial: (text) => set({ streamPartial: text }),
  setIsStreaming: (v) => set({ isStreaming: v }),
  clearStreamText: () => set({ streamText: '', streamPartial: '', streamSegments: [] }),

  // Settings
  settings: loadSettings(),
  updateSettings: (partial) => {
    const newSettings = { ...get().settings, ...partial }
    localStorage.setItem('stt-settings', JSON.stringify(newSettings))
    set({ settings: newSettings })
  },

  // Toasts
  toasts: [],
  addToast: (message, type = 'info', duration = 4000) => {
    const id = generateId()
    set((s) => ({ toasts: [...s.toasts, { id, message, type, duration }] }))
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, duration)
    }
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  // History
  saveCurrentTranscript: async (mode) => {
    const state = get()
    if (!state.settings.historyEnabled) return
    const text = mode === 'batch' ? state.batchText : state.streamText
    const segments = mode === 'batch' ? state.batchSegments : state.streamSegments
    if (!text.trim()) return
    const entry: TranscriptEntry = {
      id: generateId(),
      createdAt: Date.now(),
      mode,
      text,
      segments,
      language: state.settings.language,
      modelId: state.modelId || 'unknown',
    }
    await saveTranscript(entry)
  },

  isCrossOriginIsolated: typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated,
}))

// Theme management
export function applyTheme(theme: AppSettings['theme']) {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else if (theme === 'light') {
    root.classList.remove('dark')
  } else {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }
}

// Model size helper
export function getModelUrl(size: ModelSize): string {
  return `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-${size}.bin`
}
