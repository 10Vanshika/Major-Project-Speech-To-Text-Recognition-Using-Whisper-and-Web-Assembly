import { useCallback } from 'react'
import { useAppStore } from '@/stores/app-store'
import { useWhisperWorker } from '@/hooks/use-whisper-worker'
import { MODEL_INFO } from '@/types'
import { Button } from '@/components/ui/button'
import { ProgressBar } from '@/components/ui/progress-bar'
import { StatusChip } from '@/components/ui/status-chip'
import { Download, Check } from 'lucide-react'

export function ModelPicker() {
  const {
    workerState,
    workerDetail,
    modelId,
    modelLoaded,
    modelProgress,
    settings,
    updateSettings,
    addToast,
    setModelId,
  } = useAppStore()
  const { initModel } = useWhisperWorker()

  const handleLoadModel = useCallback(() => {
    const size = settings.modelSize
    console.log('[STT:ModelPicker] Loading model: %s', size)
    initModel(size)
    setModelId(size)
    addToast(`Loading ${size} model... (first time downloads ~75-466 MB)`, 'info', 5000)
  }, [settings.modelSize, initModel, setModelId, addToast])

  const isLoading = workerState === 'loading'

  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
          Model
        </h3>
        <StatusChip state={workerState} detail={workerDetail} />
      </div>

      {/* Model size selector */}
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
          Model Size
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {MODEL_INFO.map((m) => (
            <button
              key={m.id}
              onClick={() => updateSettings({ modelSize: m.size })}
              className={`rounded-lg px-3 py-2 text-left text-xs transition-colors border cursor-pointer ${
                settings.modelSize === m.size
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-700 dark:text-gray-300'
              }`}
              disabled={isLoading}
            >
              <div className="font-medium flex items-center gap-1">
                {m.name}
                {modelId === m.id && modelLoaded && (
                  <Check className="h-3 w-3 text-emerald-600" />
                )}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-gray-500 mt-0.5">
                {m.fileSize} &middot; {m.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Loading progress */}
      {isLoading && (
        <div className="space-y-1">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {workerDetail || 'Loading model...'}
          </div>
          <ProgressBar value={modelProgress} showPercentage color="blue" />
        </div>
      )}

      {/* Load button */}
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start"
        onClick={handleLoadModel}
        disabled={isLoading || (modelLoaded && modelId === settings.modelSize)}
      >
        <Download className="h-4 w-4" />
        {modelLoaded && modelId === settings.modelSize
          ? `${settings.modelSize} loaded`
          : `Load ${settings.modelSize} model`}
      </Button>

      <div className="text-[10px] text-gray-400 dark:text-gray-500">
        Models are downloaded and cached automatically by the browser on first use.
      </div>

      {/* Current model info */}
      {modelLoaded && modelId && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-900/30 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
          Active: <strong>{modelId}</strong>
        </div>
      )}
    </div>
  )
}
