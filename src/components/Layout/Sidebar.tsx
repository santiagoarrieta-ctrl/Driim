import { Brain, LayoutDashboard, FileText, FolderOpen, Video, Settings, Plus, Mic, ChevronLeft, Star } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import type { SidebarSection } from '@/types'

const NAV_ITEMS: { id: SidebarSection; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'notes', label: 'All Notes', icon: FileText },
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'meetings', label: 'Meetings', icon: Video },
]

export function Sidebar() {
  const {
    activeSection,
    setActiveSection,
    projects,
    sidebarOpen,
    setSidebarOpen,
    setRecordingModalOpen,
    notes,
  } = useAppStore()

  const starredNotes = notes.filter((n) => n.is_starred)

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-30 h-full flex flex-col bg-surface-1 border-r border-white/5',
          'transition-all duration-300 ease-in-out',
          sidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-16'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/5">
          <div className={cn('flex items-center gap-2.5', !sidebarOpen && 'lg:justify-center lg:w-full')}>
            <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center flex-shrink-0">
              <Brain className="w-4 h-4 text-white" />
            </div>
            {sidebarOpen && (
              <span className="font-semibold text-white text-lg tracking-tight">Driim</span>
            )}
          </div>
          {sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70 transition-colors lg:flex hidden"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Record button */}
        <div className={cn('px-3 pt-4 pb-2', !sidebarOpen && 'lg:px-2')}>
          <button
            onClick={() => setRecordingModalOpen(true)}
            className={cn(
              'btn-primary w-full flex items-center gap-2 justify-center',
              !sidebarOpen && 'lg:px-0 lg:py-2.5 lg:aspect-square lg:rounded-xl'
            )}
          >
            <Mic className="w-4 h-4 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">New Recording</span>}
          </button>
        </div>

        {/* Main nav */}
        <nav className="px-3 py-2 flex-1 overflow-y-auto scrollbar-none">
          <div className="space-y-0.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveSection(id)
                  setSidebarOpen(false)
                }}
                className={cn(
                  'sidebar-item w-full',
                  activeSection === id && 'sidebar-item-active',
                  !sidebarOpen && 'lg:justify-center lg:px-0 lg:py-2.5'
                )}
                title={!sidebarOpen ? label : undefined}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span>{label}</span>}
              </button>
            ))}
          </div>

          {/* Projects section */}
          {sidebarOpen && (
            <div className="mt-6">
              <div className="flex items-center justify-between px-3 mb-2">
                <span className="text-xs font-semibold text-white/30 uppercase tracking-widest">
                  Projects
                </span>
                <button
                  onClick={() => setActiveSection('projects')}
                  className="p-0.5 rounded hover:bg-white/5 text-white/30 hover:text-white/60 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-0.5">
                {projects.slice(0, 5).map((project) => (
                  <button
                    key={project.id}
                    onClick={() => {
                      useAppStore.getState().setActiveProjectId(project.id)
                      setActiveSection('projects')
                      setSidebarOpen(false)
                    }}
                    className="sidebar-item w-full group"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="truncate flex-1 text-left">{project.name}</span>
                    <span className="text-xs text-white/30 group-hover:text-white/40 ml-auto">
                      {project.note_count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Starred section */}
          {sidebarOpen && starredNotes.length > 0 && (
            <div className="mt-6">
              <div className="px-3 mb-2">
                <span className="text-xs font-semibold text-white/30 uppercase tracking-widest">
                  Starred
                </span>
              </div>
              <div className="space-y-0.5">
                {starredNotes.slice(0, 3).map((note) => (
                  <button
                    key={note.id}
                    onClick={() => {
                      useAppStore.getState().setActiveNoteId(note.id)
                      setActiveSection('notes')
                      setSidebarOpen(false)
                    }}
                    className="sidebar-item w-full"
                  >
                    <Star className="w-3.5 h-3.5 flex-shrink-0 text-accent-yellow fill-accent-yellow" />
                    <span className="truncate text-left">{note.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Settings */}
        <div className="px-3 pb-4 border-t border-white/5 pt-3">
          <button
            onClick={() => setActiveSection('settings')}
            className={cn(
              'sidebar-item w-full',
              activeSection === 'settings' && 'sidebar-item-active',
              !sidebarOpen && 'lg:justify-center lg:px-0 lg:py-2.5'
            )}
            title={!sidebarOpen ? 'Settings' : undefined}
          >
            <Settings className="w-4 h-4 flex-shrink-0" />
            {sidebarOpen && <span>Settings</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
