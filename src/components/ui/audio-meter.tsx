import { cn } from '@/lib/utils'

interface AudioMeterProps {
  level: number // 0-1
  className?: string
}

export function AudioMeter({ level, className }: AudioMeterProps) {
  const bars = 20
  const activeBars = Math.round(level * bars)

  return (
    <div
      className={cn('flex items-end gap-0.5 h-8', className)}
      role="meter"
      aria-label="Audio level"
      aria-valuenow={Math.round(level * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'w-1 rounded-full transition-all duration-75',
            i < activeBars
              ? i < bars * 0.6
                ? 'bg-emerald-500'
                : i < bars * 0.85
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              : 'bg-gray-200 dark:bg-gray-700',
          )}
          style={{
            height: `${((i + 1) / bars) * 100}%`,
          }}
        />
      ))}
    </div>
  )
}
