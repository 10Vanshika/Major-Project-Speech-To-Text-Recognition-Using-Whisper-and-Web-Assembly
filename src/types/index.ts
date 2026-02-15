// ─── Worker Messaging ───────────────────────────────────────────────

export interface InitMessage {
  type: 'init'
  modelId: string
}

export interface AudioMessage {
  type: 'audio'
  frames: AudioFrame[]
}

export interface TranscribeMessage {
  type: 'transcribe'
  pcm_f32: Float32Array
  sample_rate_hz: 16000
}

export interface AbortMessage {
  type: 'abort'
}

export type WorkerInMessage = InitMessage | AudioMessage | TranscribeMessage | AbortMessage

export interface StatusMessage {
  type: 'status'
  state: WorkerState
  detail?: string
  progress?: number
}

export interface PartialMessage {
  type: 'partial'
  text: string
  t0_ms?: number
  t1_ms?: number
}

export interface FinalMessage {
  type: 'final'
  text: string
  segments?: TranscriptSegment[]
}

export interface ProgressMessage {
  type: 'progress'
  loaded: number
  total: number
}

export type WorkerOutMessage = StatusMessage | PartialMessage | FinalMessage | ProgressMessage

// ─── Audio ──────────────────────────────────────────────────────────

export interface AudioFrame {
  ts_ms: number
  sample_rate_hz: 16000
  pcm_f32: Float32Array
}

// ─── Model ──────────────────────────────────────────────────────────

export type ModelSize = 'tiny' | 'tiny.en' | 'base' | 'base.en' | 'small' | 'small.en'

export interface ModelInfo {
  id: string
  name: string
  size: ModelSize
  fileSize: string
  description: string
}

export interface ModelOptions {
  language?: string
  task?: 'transcribe' | 'translate'
  threads?: number
}

export interface CachedModel {
  id: string
  size: ModelSize
  data: ArrayBuffer
  cachedAt: number
  fileSize: number
}

// ─── App State ──────────────────────────────────────────────────────

export type WorkerState = 'idle' | 'loading' | 'ready' | 'running' | 'error'
export type AppMode = 'dictation' | 'batch'

export interface TranscriptSegment {
  id: number
  text: string
  t0: number
  t1: number
}

export interface TranscriptEntry {
  id: string
  createdAt: number
  mode: AppMode
  text: string
  segments: TranscriptSegment[]
  language: string
  modelId: string
  duration_ms?: number
}

// ─── Settings ───────────────────────────────────────────────────────

export interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  language: string
  task: 'transcribe' | 'translate'
  threads: number
  autoThreads: boolean
  modelSize: ModelSize
  historyEnabled: boolean
  maxHistoryItems: number
  vadEnabled: boolean
  vadThreshold: number
  chunkDuration: number
  overlapDuration: number
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  language: 'auto',
  task: 'transcribe',
  threads: 4,
  autoThreads: true,
  modelSize: 'tiny',
  historyEnabled: true,
  maxHistoryItems: 50,
  vadEnabled: true,
  vadThreshold: 0.01,
  chunkDuration: 5.0,
  overlapDuration: 0.2,
}

// ─── Languages ──────────────────────────────────────────────────────

export const LANGUAGES: Record<string, string> = {
  auto: 'Auto Detect',
  en: 'English',
  zh: 'Chinese',
  de: 'German',
  es: 'Spanish',
  ru: 'Russian',
  ko: 'Korean',
  fr: 'French',
  ja: 'Japanese',
  pt: 'Portuguese',
  tr: 'Turkish',
  pl: 'Polish',
  ca: 'Catalan',
  nl: 'Dutch',
  ar: 'Arabic',
  sv: 'Swedish',
  it: 'Italian',
  id: 'Indonesian',
  hi: 'Hindi',
  fi: 'Finnish',
  vi: 'Vietnamese',
  he: 'Hebrew',
  uk: 'Ukrainian',
  el: 'Greek',
  ms: 'Malay',
  cs: 'Czech',
  ro: 'Romanian',
  da: 'Danish',
  hu: 'Hungarian',
  ta: 'Tamil',
  no: 'Norwegian',
  th: 'Thai',
  ur: 'Urdu',
  hr: 'Croatian',
  bg: 'Bulgarian',
  lt: 'Lithuanian',
  la: 'Latin',
  mi: 'Maori',
  ml: 'Malayalam',
  cy: 'Welsh',
  sk: 'Slovak',
  te: 'Telugu',
  fa: 'Persian',
  lv: 'Latvian',
  bn: 'Bengali',
  sr: 'Serbian',
  az: 'Azerbaijani',
  sl: 'Slovenian',
  kn: 'Kannada',
  et: 'Estonian',
  mk: 'Macedonian',
  br: 'Breton',
  eu: 'Basque',
  is: 'Icelandic',
  hy: 'Armenian',
  ne: 'Nepali',
  mn: 'Mongolian',
  bs: 'Bosnian',
  kk: 'Kazakh',
  sq: 'Albanian',
  sw: 'Swahili',
  gl: 'Galician',
  mr: 'Marathi',
  pa: 'Panjabi',
  si: 'Sinhala',
  km: 'Khmer',
  sn: 'Shona',
  yo: 'Yoruba',
  so: 'Somali',
  af: 'Afrikaans',
  oc: 'Occitan',
  ka: 'Georgian',
  be: 'Belarusian',
  tg: 'Tajik',
  sd: 'Sindhi',
  gu: 'Gujarati',
  am: 'Amharic',
  yi: 'Yiddish',
  lo: 'Lao',
  uz: 'Uzbek',
  fo: 'Faroese',
  ht: 'Haitian Creole',
  ps: 'Pashto',
  tk: 'Turkmen',
  nn: 'Nynorsk',
  mt: 'Maltese',
  sa: 'Sanskrit',
  lb: 'Luxembourgish',
  my: 'Myanmar',
  bo: 'Tibetan',
  tl: 'Tagalog',
  mg: 'Malagasy',
  as: 'Assamese',
  tt: 'Tatar',
  haw: 'Hawaiian',
  ln: 'Lingala',
  ha: 'Hausa',
  ba: 'Bashkir',
  jw: 'Javanese',
  su: 'Sundanese',
}

export const MODEL_INFO: ModelInfo[] = [
  { id: 'tiny', name: 'Tiny', size: 'tiny', fileSize: '75 MB', description: 'Fastest, lower accuracy' },
  { id: 'tiny.en', name: 'Tiny (English)', size: 'tiny.en', fileSize: '75 MB', description: 'English only, faster' },
  { id: 'base', name: 'Base', size: 'base', fileSize: '142 MB', description: 'Good balance of speed and accuracy' },
  { id: 'base.en', name: 'Base (English)', size: 'base.en', fileSize: '142 MB', description: 'English only, better accuracy' },
  { id: 'small', name: 'Small', size: 'small', fileSize: '466 MB', description: 'Best accuracy, slower' },
  { id: 'small.en', name: 'Small (English)', size: 'small.en', fileSize: '466 MB', description: 'English only, best accuracy' },
]
