import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAppStore, applyTheme } from '@/stores/app-store'
import { StatusChip } from '@/components/ui/status-chip'
import {
  Mic,
  FileAudio,
  History,
  Settings,
  Info,
  Sun,
  Moon,
  Monitor,
  AudioWaveform,
} from 'lucide-react'

const navItems = [
  { to: '/', icon: Mic, label: 'Dictation' },
  { to: '/batch', icon: FileAudio, label: 'Batch Transcribe' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
  { to: '/about', icon: Info, label: 'About' },
]

export function Sidebar() {
  const { settings, updateSettings, workerState, workerDetail } = useAppStore()

  const cycleTheme = () => {
    const next =
      settings.theme === 'light' ? 'dark' : settings.theme === 'dark' ? 'system' : 'light'
    updateSettings({ theme: next })
    applyTheme(next)
  }

  const ThemeIcon =
    settings.theme === 'light' ? Sun : settings.theme === 'dark' ? Moon : Monitor

  return (
    <aside className="flex flex-col w-60 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-blue-600 text-white">
          <AudioWaveform className="h-4.5 w-4.5" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-gray-900 dark:text-white">Whisper STT</h1>
          <p className="text-[10px] text-gray-500 dark:text-gray-400">Local Speech-to-Text</p>
        </div>
      </div>

      {/* Status */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <StatusChip state={workerState} detail={workerDetail} className="w-full justify-center" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-3 space-y-0.5" aria-label="Main navigation">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Theme toggle */}
      <div className="px-3 py-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={cycleTheme}
          className="flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
          aria-label={`Theme: ${settings.theme}`}
        >
          <ThemeIcon className="h-4 w-4" />
          <span className="capitalize">{settings.theme} Theme</span>
        </button>
      </div>
    </aside>
  )
}
