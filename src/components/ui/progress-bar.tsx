import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number // 0-1
  className?: string
  showPercentage?: boolean
  size?: 'sm' | 'md'
  color?: 'blue' | 'emerald' | 'amber'
}

const colorMap = {
  blue: 'bg-blue-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
}

export function ProgressBar({
  value,
  className,
  showPercentage = false,
  size = 'md',
  color = 'blue',
}: ProgressBarProps) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700',
          size === 'sm' ? 'h-1.5' : 'h-2.5',
        )}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 ease-out',
            colorMap[color],
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showPercentage && (
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 tabular-nums w-10 text-right">
          {pct}%
        </span>
      )}
    </div>
  )
}
