import { Mic, FileText, Video, Upload, Star, Clock, ChevronRight } from 'lucide-react'
import { cn, formatRelativeTime, formatDuration, truncate } from '@/lib/utils'
import { useAppStore } from '@/lib/store'
import type { Note } from '@/types'

const TYPE_ICONS: Record<string, React.ElementType> = {
  voice: Mic,
  text: FileText,
  meeting: Video,
  upload: Upload,
}

const TYPE_COLORS: Record<string, string> = {
  voice: 'text-brand-400 bg-brand-500/10',
  text: 'text-accent-blue bg-accent-blue/10',
  meeting: 'text-accent-yellow bg-accent-yellow/10',
  upload: 'text-accent-green bg-accent-green/10',
}

interface NoteCardProps {
  note: Note
  layout?: 'grid' | 'list'
}

export function NoteCard({ note, layout = 'grid' }: NoteCardProps) {
  const { setActiveNoteId, setActiveSection, updateNote, projects } = useAppStore()
  const Icon = TYPE_ICONS[note.type] ?? FileText
  const colorClass = TYPE_COLORS[note.type] ?? TYPE_COLORS.text

  const project = projects.find((p) => p.id === note.project_id)

  const handleClick = () => {
    setActiveNoteId(note.id)
    setActiveSection('notes')
  }

  const handleStar = (e: React.MouseEvent) => {
    e.stopPropagation()
    updateNote(note.id, { is_starred: !note.is_starred })
  }

  if (layout === 'list') {
    return (
      <div
        onClick={handleClick}
        className="group flex items-start gap-4 p-4 rounded-xl hover:bg-surface-3/50 cursor-pointer transition-all duration-150 border border-transparent hover:border-white/5 animate-fade-in"
      >
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5', colorClass)}>
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium text-white text-sm leading-snug truncate">{note.title}</h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {note.duration && (
                <span className="text-xs text-white/30 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDuration(note.duration)}
                </span>
              )}
              <button
                onClick={handleStar}
                className={cn(
                  'opacity-0 group-hover:opacity-100 transition-opacity',
                  note.is_starred && 'opacity-100'
                )}
              >
                <Star
                  className={cn(
                    'w-3.5 h-3.5 transition-colors',
                    note.is_starred
                      ? 'text-accent-yellow fill-accent-yellow'
                      : 'text-white/30 hover:text-accent-yellow'
                  )}
                />
              </button>
            </div>
          </div>
          <p className="text-xs text-white/40 mt-1 line-clamp-1">
            {note.summary ?? truncate(note.content, 120)}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {project && (
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{
                  color: project.color,
                  backgroundColor: `${project.color}18`,
                }}
              >
                {project.name}
              </span>
            )}
            {note.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="tag text-xs">
                {tag}
              </span>
            ))}
            <span className="text-xs text-white/25 ml-auto">{formatRelativeTime(note.created_at)}</span>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/40 flex-shrink-0 mt-1 transition-colors" />
      </div>
    )
  }

  return (
    <div
      onClick={handleClick}
      className="card-hover group flex flex-col gap-3 animate-fade-in"
    >
      <div className="flex items-start justify-between">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', colorClass)}>
          <Icon className="w-4 h-4" />
        </div>
        <button onClick={handleStar}>
          <Star
            className={cn(
              'w-4 h-4 transition-colors',
              note.is_starred
                ? 'text-accent-yellow fill-accent-yellow'
                : 'text-white/20 hover:text-accent-yellow opacity-0 group-hover:opacity-100'
            )}
          />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-white text-sm leading-snug line-clamp-2">{note.title}</h3>
        <p className="text-xs text-white/40 mt-1.5 line-clamp-2">
          {note.summary ?? truncate(note.content, 100)}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {note.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag">
            #{tag}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-white/5">
        <span className="text-xs text-white/25">{formatRelativeTime(note.created_at)}</span>
        <div className="flex items-center gap-2">
          {note.duration && (
            <span className="text-xs text-white/30 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(note.duration)}
            </span>
          )}
          {project && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ color: project.color, backgroundColor: `${project.color}18` }}
            >
              {project.name}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
