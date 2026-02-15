import { useState, useRef, useEffect } from 'react'
import type { TranscriptEntry } from '@/types'
import { exportTxt, exportJson, exportSrt, exportVtt, downloadFile } from '@/lib/export'
import { Button } from '@/components/ui/button'
import { Download, FileText, FileJson, Captions, ChevronDown } from 'lucide-react'

interface ExportMenuProps {
  entry: TranscriptEntry
  disabled?: boolean
}

export function ExportMenu({ entry, disabled }: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleExport = (format: 'txt' | 'json' | 'srt' | 'vtt') => {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')
    const baseName = `transcript-${timestamp}`

    switch (format) {
      case 'txt':
        downloadFile(exportTxt(entry), `${baseName}.txt`, 'text/plain')
        break
      case 'json':
        downloadFile(exportJson(entry), `${baseName}.json`, 'application/json')
        break
      case 'srt':
        downloadFile(exportSrt(entry.segments), `${baseName}.srt`, 'text/plain')
        break
      case 'vtt':
        downloadFile(exportVtt(entry.segments), `${baseName}.vtt`, 'text/vtt')
        break
    }
    setIsOpen(false)
  }

  return (
    <div ref={menuRef} className="relative">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        aria-label="Export transcript"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Download className="h-3.5 w-3.5" />
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Export As
          </div>
          <button
            onClick={() => handleExport('txt')}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
          >
            <FileText className="h-4 w-4" />
            Plain Text (.txt)
          </button>
          <button
            onClick={() => handleExport('json')}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
          >
            <FileJson className="h-4 w-4" />
            JSON (.json)
          </button>
          {entry.segments.length > 0 && (
            <>
              <div className="mx-3 my-1 border-t border-gray-100 dark:border-gray-700" />
              <button
                onClick={() => handleExport('srt')}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <Captions className="h-4 w-4" />
                SubRip (.srt)
              </button>
              <button
                onClick={() => handleExport('vtt')}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <Captions className="h-4 w-4" />
                WebVTT (.vtt)
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
