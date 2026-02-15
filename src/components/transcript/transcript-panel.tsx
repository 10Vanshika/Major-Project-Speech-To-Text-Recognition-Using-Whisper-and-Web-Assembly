import { useState, useCallback, useRef, useEffect } from 'react'
import type { TranscriptSegment, TranscriptEntry } from '@/types'
import { Button } from '@/components/ui/button'
import { ExportMenu } from './export-menu'
import { cn, formatTimestamp } from '@/lib/utils'
import {
  Copy,
  Search,
  X,
  Clock,
  AlignLeft,
  Check,
  Edit3,
} from 'lucide-react'

interface TranscriptPanelProps {
  text: string
  segments: TranscriptSegment[]
  partial?: string
  mode: 'batch' | 'dictation'
  modelId: string
  language: string
  isProcessing?: boolean
  className?: string
  onTextChange?: (text: string) => void
}

export function TranscriptPanel({
  text,
  segments,
  partial,
  mode,
  modelId,
  language,
  isProcessing,
  className,
  onTextChange,
}: TranscriptPanelProps) {
  const [viewMode, setViewMode] = useState<'text' | 'segments'>('text')
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(text)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [copied, setCopied] = useState(false)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setEditText(text)
  }, [text])

  // Auto-scroll to bottom during streaming
  useEffect(() => {
    if (scrollRef.current && (partial || isProcessing)) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [text, partial, isProcessing])

  const handleCopy = useCallback(async () => {
    const content = isEditing ? editText : text
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [text, editText, isEditing])

  const handleSaveEdit = useCallback(() => {
    setIsEditing(false)
    onTextChange?.(editText)
  }, [editText, onTextChange])

  const displayText = isEditing ? editText : text
  const fullDisplay = displayText + (partial ? partial : '')

  // Search highlighting
  const highlightText = useCallback(
    (content: string) => {
      if (!searchQuery || !showSearch) return content
      const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
      const parts = content.split(regex)
      return parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-yellow-300 dark:bg-yellow-600 text-inherit rounded px-0.5">
            {part}
          </mark>
        ) : (
          part
        ),
      )
    },
    [searchQuery, showSearch],
  )

  const entry: TranscriptEntry = {
    id: 'current',
    createdAt: Date.now(),
    mode,
    text: isEditing ? editText : text,
    segments,
    language,
    modelId,
  }

  const isEmpty = !fullDisplay.trim() && !isProcessing

  return (
    <div className={cn('flex flex-col rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden', className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-700 px-3 py-2">
        {/* View toggle */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('text')}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
              viewMode === 'text'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300',
            )}
            aria-label="Text view"
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewMode('segments')}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
              viewMode === 'segments'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300',
            )}
            aria-label="Segments view"
          >
            <Clock className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1" />

        {/* Search */}
        {showSearch && (
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg px-2 py-1">
            <Search className="h-3 w-3 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs w-32 outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400"
              placeholder="Search..."
              autoFocus
            />
            <button
              onClick={() => {
                setShowSearch(false)
                setSearchQuery('')
              }}
              className="cursor-pointer"
              aria-label="Close search"
            >
              <X className="h-3 w-3 text-gray-400 hover:text-gray-600" />
            </button>
          </div>
        )}
        {!showSearch && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setShowSearch(true)}
            aria-label="Search transcript"
            disabled={isEmpty}
          >
            <Search className="h-3.5 w-3.5" />
          </Button>
        )}

        {/* Edit toggle */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => (isEditing ? handleSaveEdit() : setIsEditing(true))}
          aria-label={isEditing ? 'Save edits' : 'Edit transcript'}
          disabled={isEmpty}
        >
          {isEditing ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Edit3 className="h-3.5 w-3.5" />}
        </Button>

        {/* Copy */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleCopy}
          aria-label="Copy transcript"
          disabled={isEmpty}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </Button>

        {/* Export */}
        <ExportMenu entry={entry} disabled={isEmpty} />
      </div>

      {/* Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-[200px] max-h-[500px]">
        {isEmpty ? (
          <div className="flex items-center justify-center h-full min-h-[200px] text-gray-400 dark:text-gray-500 text-sm">
            {mode === 'batch'
              ? 'Upload or record audio to see the transcript here'
              : 'Start dictation to see live transcription here'}
          </div>
        ) : viewMode === 'text' ? (
          <div className="p-4">
            {isEditing ? (
              <textarea
                ref={textRef}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full min-h-[200px] bg-transparent text-sm text-gray-900 dark:text-gray-100 leading-relaxed outline-none resize-none font-mono"
                aria-label="Edit transcript"
              />
            ) : (
              <div className="text-sm text-gray-900 dark:text-gray-100 leading-relaxed whitespace-pre-wrap">
                {highlightText(fullDisplay)}
                {isProcessing && (
                  <span className="inline-block w-2 h-4 bg-blue-500 ml-0.5 animate-pulse rounded-sm" />
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="flex gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
              >
                <div className="text-[10px] font-mono text-gray-400 dark:text-gray-500 pt-0.5 whitespace-nowrap tabular-nums">
                  {formatTimestamp(seg.t0)}
                </div>
                <div className="text-sm text-gray-900 dark:text-gray-100 flex-1">
                  {highlightText(seg.text)}
                </div>
              </div>
            ))}
            {partial && (
              <div className="flex gap-3 px-4 py-2.5 bg-blue-50/50 dark:bg-blue-900/10">
                <div className="text-[10px] font-mono text-blue-400 pt-0.5">...</div>
                <div className="text-sm text-blue-600 dark:text-blue-400 flex-1 italic">
                  {partial}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
