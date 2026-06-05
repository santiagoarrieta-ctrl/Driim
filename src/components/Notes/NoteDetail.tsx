import {
  ArrowLeft,
  Mic,
  FileText,
  Video,
  Star,
  Tag,
  Clock,
  Calendar,
  Trash2,
  Edit3,
  Users,
  CheckSquare,
  Lightbulb,
  MessageSquare,
  Play,
  Pause,
  FolderOpen,
} from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { cn, formatDateTime, formatDuration } from '@/lib/utils'
import type { Note } from '@/types'

const TYPE_ICONS: Record<string, React.ElementType> = {
  voice: Mic,
  text: FileText,
  meeting: Video,
  upload: FileText,
}

const TYPE_COLORS: Record<string, string> = {
  voice: 'text-brand-400 bg-brand-500/10',
  text: 'text-accent-blue bg-accent-blue/10',
  meeting: 'text-accent-yellow bg-accent-yellow/10',
  upload: 'text-accent-green bg-accent-green/10',
}

interface NoteDetailProps {
  note: Note
}

export function NoteDetail({ note }: NoteDetailProps) {
  const { setActiveNoteId, updateNote, deleteNote, projects, setActiveSection } = useAppStore()
  const [isPlaying, setIsPlaying] = useState(false)

  const Icon = TYPE_ICONS[note.type] ?? FileText
  const colorClass = TYPE_COLORS[note.type] ?? TYPE_COLORS.text
  const project = projects.find((p) => p.id === note.project_id)

  const handleDelete = () => {
    deleteNote(note.id)
    setActiveNoteId(null)
  }

  return (
    <div className="flex flex-col h-full animate-slide-up">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0">
        <button
          onClick={() => setActiveNoteId(null)}
          className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateNote(note.id, { is_starred: !note.is_starred })}
            className="p-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <Star
              className={cn(
                'w-4 h-4 transition-colors',
                note.is_starred ? 'text-accent-yellow fill-accent-yellow' : 'text-white/40 hover:text-accent-yellow'
              )}
            />
          </button>
          <button className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-colors">
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 rounded-xl hover:bg-accent-red/10 text-white/40 hover:text-accent-red transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* Title and type */}
        <div className="flex items-start gap-3">
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5', colorClass)}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-white leading-tight">{note.title}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-white/40">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateTime(note.created_at)}
              </span>
              {note.duration && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(note.duration)}
                </span>
              )}
              {project && (
                <button
                  onClick={() => {
                    useAppStore.getState().setActiveProjectId(project.id)
                    setActiveSection('projects')
                  }}
                  className="flex items-center gap-1 hover:text-white/60 transition-colors"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span style={{ color: project.color }}>{project.name}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Audio player (if voice note) */}
        {(note.type === 'voice' || note.type === 'meeting') && note.duration && (
          <div className="bg-surface-3 rounded-2xl p-4 flex items-center gap-4">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="w-10 h-10 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0 hover:bg-brand-600 transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white ml-0.5" />}
            </button>
            <div className="flex-1">
              <div className="flex gap-0.5 items-center h-8">
                {Array.from({ length: 40 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full bg-brand-500/30"
                    style={{ height: `${20 + Math.sin(i * 0.8) * 15 + Math.random() * 10}%` }}
                  />
                ))}
              </div>
            </div>
            <span className="text-xs text-white/40 flex-shrink-0 font-mono">
              {formatDuration(note.duration)}
            </span>
          </div>
        )}

        {/* AI Summary */}
        {note.summary && (
          <div className="bg-brand-500/8 border border-brand-500/20 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Lightbulb className="w-4 h-4 text-brand-400" />
              <span className="text-sm font-semibold text-brand-300">AI Summary</span>
            </div>
            <p className="text-sm text-white/70 leading-relaxed">{note.summary}</p>
          </div>
        )}

        {/* Meeting specifics */}
        {note.type === 'meeting' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {note.action_items && note.action_items.length > 0 && (
              <div className="bg-surface-3 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckSquare className="w-4 h-4 text-accent-green" />
                  <span className="text-sm font-semibold text-white">Action Items</span>
                </div>
                <ul className="space-y-2">
                  {note.action_items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                      <span className="w-5 h-5 rounded-full bg-accent-green/15 text-accent-green text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-medium">
                        {i + 1}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {note.key_decisions && note.key_decisions.length > 0 && (
              <div className="bg-surface-3 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-accent-yellow" />
                  <span className="text-sm font-semibold text-white">Key Decisions</span>
                </div>
                <ul className="space-y-2">
                  {note.key_decisions.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-yellow flex-shrink-0 mt-2" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {note.participants && note.participants.length > 0 && (
              <div className="bg-surface-3 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-accent-blue" />
                  <span className="text-sm font-semibold text-white">Participants</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {note.participants.map((p) => (
                    <span key={p} className="tag">{p}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Full transcript */}
        <div className="bg-surface-2 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-white/40" />
            <span className="text-sm font-semibold text-white/60">
              {note.type === 'voice' || note.type === 'meeting' ? 'Transcript' : 'Content'}
            </span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">{note.content}</p>
        </div>

        {/* Tags */}
        {note.tags.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Tag className="w-3.5 h-3.5 text-white/30" />
              <span className="text-xs text-white/30 font-medium uppercase tracking-wider">Tags</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {note.tags.map((tag) => (
                <span key={tag} className="tag-brand">#{tag}</span>
              ))}
            </div>
          </div>
        )}

        {/* Ask Claude */}
        <button
          className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 hover:bg-brand-500/15 transition-colors text-brand-300 font-medium text-sm"
          onClick={() => {
            useAppStore.getState().setActiveSection('notes')
          }}
        >
          <MessageSquare className="w-4 h-4" />
          Ask Claude about this note
        </button>
      </div>
    </div>
  )
}
