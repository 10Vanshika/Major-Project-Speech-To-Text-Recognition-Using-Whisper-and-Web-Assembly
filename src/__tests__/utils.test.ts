import { describe, it, expect } from 'vitest'
import { formatTimestamp, formatSrtTimestamp, formatDuration, formatFileSize, generateId } from '../lib/utils'

describe('formatTimestamp', () => {
  it('formats zero', () => {
    expect(formatTimestamp(0)).toBe('00:00:00.000')
  })

  it('formats seconds and milliseconds', () => {
    expect(formatTimestamp(2500)).toBe('00:00:02.500')
  })

  it('formats minutes', () => {
    expect(formatTimestamp(125000)).toBe('00:02:05.000')
  })

  it('formats hours', () => {
    expect(formatTimestamp(3661000)).toBe('01:01:01.000')
  })
})

describe('formatSrtTimestamp', () => {
  it('uses comma separator', () => {
    expect(formatSrtTimestamp(2500)).toBe('00:00:02,500')
  })
})

describe('formatDuration', () => {
  it('formats milliseconds', () => {
    expect(formatDuration(500)).toBe('500ms')
  })

  it('formats seconds', () => {
    expect(formatDuration(5000)).toBe('5s')
  })

  it('formats minutes and seconds', () => {
    expect(formatDuration(125000)).toBe('2m 5s')
  })
})

describe('formatFileSize', () => {
  it('formats bytes', () => {
    expect(formatFileSize(500)).toBe('500 B')
  })

  it('formats kilobytes', () => {
    expect(formatFileSize(1500)).toBe('1.5 KB')
  })

  it('formats megabytes', () => {
    expect(formatFileSize(75 * 1024 * 1024)).toBe('75.0 MB')
  })
})

describe('generateId', () => {
  it('generates unique ids', () => {
    const a = generateId()
    const b = generateId()
    expect(a).not.toBe(b)
  })

  it('returns a string', () => {
    expect(typeof generateId()).toBe('string')
  })
})
