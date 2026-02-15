import type { TranscriptSegment, TranscriptEntry } from '@/types'
import { formatSrtTimestamp, formatVttTimestamp } from './utils'

export function exportTxt(entry: TranscriptEntry): string {
  return entry.text.trim()
}

export function exportJson(entry: TranscriptEntry): string {
  return JSON.stringify(
    {
      text: entry.text,
      language: entry.language,
      model: entry.modelId,
      createdAt: new Date(entry.createdAt).toISOString(),
      duration_ms: entry.duration_ms,
      segments: entry.segments.map((s) => ({
        id: s.id,
        start: s.t0,
        end: s.t1,
        text: s.text,
      })),
    },
    null,
    2,
  )
}

export function exportSrt(segments: TranscriptSegment[]): string {
  if (segments.length === 0) return ''
  return segments
    .map((seg, i) => {
      const start = formatSrtTimestamp(seg.t0)
      const end = formatSrtTimestamp(seg.t1)
      return `${i + 1}\n${start} --> ${end}\n${seg.text.trim()}\n`
    })
    .join('\n')
}

export function exportVtt(segments: TranscriptSegment[]): string {
  if (segments.length === 0) return 'WEBVTT\n'
  const cues = segments
    .map((seg) => {
      const start = formatVttTimestamp(seg.t0)
      const end = formatVttTimestamp(seg.t1)
      return `${start} --> ${end}\n${seg.text.trim()}\n`
    })
    .join('\n')
  return `WEBVTT\n\n${cues}`
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
