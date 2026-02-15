import { cn } from '@/lib/utils'
import type { WorkerState } from '@/types'
import { Loader2, CheckCircle2, XCircle, AlertCircle, Circle } from 'lucide-react'

const stateConfig: Record<WorkerState, { label: string; color: string; icon: typeof Circle }> = {
  idle: { label: 'No Model', color: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400', icon: Circle },
  loading: { label: 'Loading', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400', icon: Loader2 },
  ready: { label: 'Ready', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400', icon: CheckCircle2 },
  running: { label: 'Processing', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400', icon: Loader2 },
  error: { label: 'Error', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400', icon: XCircle },
}

interface StatusChipProps {
  state: WorkerState
  detail?: string
  className?: string
}

export function StatusChip({ state, detail, className }: StatusChipProps) {
  const config = stateConfig[state]
  const Icon = config.icon
  const isAnimated = state === 'loading' || state === 'running'

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
        config.color,
        className,
      )}
      role="status"
      aria-label={`Status: ${config.label}${detail ? ` - ${detail}` : ''}`}
    >
      <Icon className={cn('h-3.5 w-3.5', isAnimated && 'animate-spin')} />
      <span>{detail || config.label}</span>
    </div>
  )
}

export function AlertBanner({ show, children }: { show: boolean; children: React.ReactNode }) {
  if (!show) return null
  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
      <AlertCircle className="h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  )
}
