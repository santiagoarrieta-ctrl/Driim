import {
  Mic,
  FileText,
  Brain,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  Zap,
  Video,
  FolderOpen,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { NoteCard } from '@/components/Notes/NoteCard'
import { cn, formatRelativeTime } from '@/lib/utils'

export function Dashboard() {
  const { notes, projects, setRecordingModalOpen, setActiveSection, setActiveProjectId } = useAppStore()

  const recentNotes = notes.slice(0, 3)
  const totalNotes = notes.length
  const voiceNotes = notes.filter((n) => n.type === 'voice').length
  const meetings = notes.filter((n) => n.type === 'meeting').length
  const totalDuration = notes.reduce((acc, n) => acc + (n.duration ?? 0), 0)
  const totalMinutes = Math.floor(totalDuration / 60)

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero greeting */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600/40 via-brand-500/20 to-surface-2 border border-brand-500/20 p-6 sm:p-8">
        <div className="relative z-10">
          <p className="text-sm text-brand-300/70 font-medium mb-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            {greeting()}, Santiago 👋
          </h2>
          <p className="text-white/50 text-sm max-w-md">
            Your second brain has {totalNotes} notes across {projects.length} projects.{' '}
            {voiceNotes > 0 && `${voiceNotes} voice recordings captured.`}
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              onClick={() => setRecordingModalOpen(true)}
              className="btn-primary flex items-center gap-2 text-sm px-5"
            >
              <Mic className="w-4 h-4" />
              New Recording
            </button>
            <button
              className="flex items-center gap-2 text-sm px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium transition-colors"
              onClick={() => setActiveSection('notes')}
            >
              <Brain className="w-4 h-4" />
              Ask Claude
            </button>
          </div>
        </div>
        {/* Decorative orb */}
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
        <div className="absolute right-8 bottom-4 w-32 h-32 rounded-full bg-brand-400/5 blur-2xl pointer-events-none" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Total Notes',
            value: totalNotes,
            icon: FileText,
            color: 'text-accent-blue',
            bg: 'bg-accent-blue/10',
          },
          {
            label: 'Voice Notes',
            value: voiceNotes,
            icon: Mic,
            color: 'text-brand-400',
            bg: 'bg-brand-500/10',
          },
          {
            label: 'Meetings',
            value: meetings,
            icon: Video,
            color: 'text-accent-yellow',
            bg: 'bg-accent-yellow/10',
          },
          {
            label: 'Minutes Recorded',
            value: totalMinutes,
            icon: Clock,
            color: 'text-accent-green',
            bg: 'bg-accent-green/10',
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card flex flex-col gap-3">
            <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', bg)}>
              <Icon className={cn('w-4 h-4', color)} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-xs text-white/40 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => setRecordingModalOpen(true)}
            className="group flex items-center gap-3 p-4 rounded-2xl bg-surface-2 hover:bg-surface-3 border border-white/5 hover:border-brand-500/20 transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center group-hover:bg-brand-500/25 transition-colors">
              <Mic className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Record voice note</p>
              <p className="text-xs text-white/40">Speak, we'll transcribe</p>
            </div>
          </button>
          <button
            onClick={() => setActiveSection('meetings')}
            className="group flex items-center gap-3 p-4 rounded-2xl bg-surface-2 hover:bg-surface-3 border border-white/5 hover:border-accent-yellow/20 transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-accent-yellow/10 flex items-center justify-center group-hover:bg-accent-yellow/20 transition-colors">
              <Video className="w-5 h-5 text-accent-yellow" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Upload meeting</p>
              <p className="text-xs text-white/40">Zoom, Teams, Meet</p>
            </div>
          </button>
          <button
            onClick={() => setActiveSection('projects')}
            className="group flex items-center gap-3 p-4 rounded-2xl bg-surface-2 hover:bg-surface-3 border border-white/5 hover:border-accent-green/20 transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-accent-green/10 flex items-center justify-center group-hover:bg-accent-green/20 transition-colors">
              <FolderOpen className="w-5 h-5 text-accent-green" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">New project</p>
              <p className="text-xs text-white/40">Organize your notes</p>
            </div>
          </button>
        </div>
      </div>

      {/* Recent notes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider">Recent Notes</h3>
          <button
            onClick={() => setActiveSection('notes')}
            className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
          >
            See all <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="space-y-1">
          {recentNotes.map((note) => (
            <NoteCard key={note.id} note={note} layout="list" />
          ))}
        </div>
      </div>

      {/* Projects overview */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider">Projects</h3>
          <button
            onClick={() => setActiveSection('projects')}
            className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
          >
            See all <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {projects.map((project) => (
            <button
              key={project.id}
              onClick={() => {
                setActiveProjectId(project.id)
                setActiveSection('projects')
              }}
              className="group card text-left hover:bg-surface-3 hover:border-white/10 transition-all"
            >
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: project.color }}
                />
                <span className="font-medium text-white text-sm truncate">{project.name}</span>
              </div>
              {project.description && (
                <p className="text-xs text-white/40 line-clamp-2 mb-3">{project.description}</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/30">{project.note_count} notes</span>
                <span className="text-xs text-white/25">{formatRelativeTime(project.updated_at)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* AI insight teaser */}
      <div className="flex items-start gap-4 p-5 rounded-2xl bg-gradient-to-r from-brand-500/10 to-accent-purple/10 border border-brand-500/20">
        <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-5 h-5 text-brand-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white mb-1">Claude knows your context</p>
          <p className="text-xs text-white/50 leading-relaxed">
            Ask Claude anything about your notes — it has full context of your projects, meetings, and ideas.
            The more you capture, the smarter your second brain becomes.
          </p>
          <button className="mt-3 text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors font-medium">
            <Zap className="w-3.5 h-3.5" />
            Start a conversation
          </button>
        </div>
      </div>
    </div>
  )
}
