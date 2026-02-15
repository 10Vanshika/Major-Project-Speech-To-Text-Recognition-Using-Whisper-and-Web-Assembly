import { describe, it, expect } from 'vitest'
import { exportTxt, exportJson, exportSrt, exportVtt } from '../lib/export'
import type { TranscriptEntry, TranscriptSegment } from '../types'

const segments: TranscriptSegment[] = [
  { id: 0, text: 'Hello world.', t0: 0, t1: 2500 },
  { id: 1, text: 'This is a test.', t0: 3000, t1: 5500 },
  { id: 2, text: 'Thank you for listening.', t0: 6000, t1: 9200 },
]

const entry: TranscriptEntry = {
  id: 'test-1',
  createdAt: 1700000000000,
  mode: 'batch',
  text: 'Hello world. This is a test. Thank you for listening.',
  segments,
  language: 'en',
  modelId: 'tiny',
  duration_ms: 9200,
}

describe('exportTxt', () => {
  it('returns plain text', () => {
    const result = exportTxt(entry)
    expect(result).toBe('Hello world. This is a test. Thank you for listening.')
  })

  it('trims whitespace', () => {
    const e = { ...entry, text: '  hello  ' }
    expect(exportTxt(e)).toBe('hello')
  })
})

describe('exportJson', () => {
  it('produces valid JSON with all fields', () => {
    const result = exportJson(entry)
    const parsed = JSON.parse(result)
    expect(parsed.text).toBe(entry.text)
    expect(parsed.language).toBe('en')
    expect(parsed.model).toBe('tiny')
    expect(parsed.segments).toHaveLength(3)
    expect(parsed.segments[0].start).toBe(0)
    expect(parsed.segments[0].end).toBe(2500)
    expect(parsed.segments[0].text).toBe('Hello world.')
    expect(parsed.duration_ms).toBe(9200)
  })

  it('includes ISO date', () => {
    const result = JSON.parse(exportJson(entry))
    expect(result.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('exportSrt', () => {
  it('formats segments correctly', () => {
    const result = exportSrt(segments)
    const lines = result.split('\n')

    // First segment
    expect(lines[0]).toBe('1')
    expect(lines[1]).toBe('00:00:00,000 --> 00:00:02,500')
    expect(lines[2]).toBe('Hello world.')

    // Second segment
    expect(lines[4]).toBe('2')
    expect(lines[5]).toBe('00:00:03,000 --> 00:00:05,500')
    expect(lines[6]).toBe('This is a test.')

    // Third segment
    expect(lines[8]).toBe('3')
    expect(lines[9]).toBe('00:00:06,000 --> 00:00:09,200')
    expect(lines[10]).toBe('Thank you for listening.')
  })

  it('handles hours correctly', () => {
    const segs: TranscriptSegment[] = [
      { id: 0, text: 'After an hour.', t0: 3661000, t1: 3665000 },
    ]
    const result = exportSrt(segs)
    expect(result).toContain('01:01:01,000 --> 01:01:05,000')
  })

  it('returns empty string for no segments', () => {
    expect(exportSrt([])).toBe('')
  })
})

describe('exportVtt', () => {
  it('starts with WEBVTT header', () => {
    const result = exportVtt(segments)
    expect(result.startsWith('WEBVTT')).toBe(true)
  })

  it('uses dot for millisecond separator (not comma)', () => {
    const result = exportVtt(segments)
    expect(result).toContain('00:00:00.000 --> 00:00:02.500')
    expect(result).not.toContain(',')
  })

  it('contains all segments', () => {
    const result = exportVtt(segments)
    expect(result).toContain('Hello world.')
    expect(result).toContain('This is a test.')
    expect(result).toContain('Thank you for listening.')
  })

  it('returns header only for no segments', () => {
    const result = exportVtt([])
    expect(result).toBe('WEBVTT\n')
  })
})
