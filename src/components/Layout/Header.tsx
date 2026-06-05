import { Menu, Search, Sun, Moon, Bell } from 'lucide-react'
import { useAppStore } from '@/lib/store'

const SECTION_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  notes: 'All Notes',
  projects: 'Projects',
  meetings: 'Meetings',
  settings: 'Settings',
}

export function Header() {
  const { sidebarOpen, setSidebarOpen, activeSection, theme, toggleTheme } = useAppStore()

  return (
    <header className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-surface-0/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-xl hover:bg-white/5 text-white/50 hover:text-white transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>
        <h1 className="font-semibold text-white text-base">
          {SECTION_TITLES[activeSection] ?? activeSection}
        </h1>
      </div>

      <div className="flex items-center gap-1">
        <button
          className="p-2 rounded-xl hover:bg-white/5 text-white/50 hover:text-white transition-colors hidden sm:flex"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>
        <button
          className="p-2 rounded-xl hover:bg-white/5 text-white/50 hover:text-white transition-colors hidden sm:flex"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
        </button>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl hover:bg-white/5 text-white/50 hover:text-white transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center ml-1 cursor-pointer hover:ring-2 hover:ring-brand-500/50 transition-all">
          <span className="text-xs font-semibold text-white">D</span>
        </div>
      </div>
    </header>
  )
}
