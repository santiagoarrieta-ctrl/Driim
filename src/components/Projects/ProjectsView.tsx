import { Plus, FolderOpen, X, Check, Mic } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { NoteCard } from '@/components/Notes/NoteCard'
import { NoteDetail } from '@/components/Notes/NoteDetail'
import { cn, generateId, PROJECT_COLORS, formatRelativeTime } from '@/lib/utils'
import toast from 'react-hot-toast'

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const { addProject } = useAppStore()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(PROJECT_COLORS[0])

  const handleCreate = () => {
    if (!name.trim()) return
    addProject({
      id: generateId(),
      user_id: 'demo',
      name: name.trim(),
      description: description.trim() || undefined,
      color,
      note_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    toast.success(`Project "${name}" created!`)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-2 rounded-3xl border border-white/10 p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-white text-lg">New Project</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name…"
            className="input-base"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)…"
            className="input-base resize-none"
            rows={2}
          />
          <div>
            <p className="text-xs text-white/40 mb-2">Color</p>
            <div className="flex gap-2 flex-wrap">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={cn(
                    'w-7 h-7 rounded-full transition-all',
                    color === c ? 'ring-2 ring-offset-2 ring-offset-surface-2 ring-white/50 scale-110' : 'hover:scale-110'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-ghost flex-1 text-sm">Cancel</button>
            <button
              onClick={handleCreate}
              disabled={!name.trim()}
              className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
            >
              <Check className="w-4 h-4" />
              Create Project
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProjectsView() {
  const { projects, notes, activeProjectId, setActiveProjectId, activeNoteId, setRecordingModalOpen } = useAppStore()
  const [showNewProject, setShowNewProject] = useState(false)

  const activeProject = activeProjectId ? projects.find((p) => p.id === activeProjectId) : null
  const projectNotes = activeProject ? notes.filter((n) => n.project_id === activeProject.id) : []

  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null

  if (activeNote) {
    return <NoteDetail note={activeNote} />
  }

  if (activeProject) {
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveProjectId(null)}
            className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm"
          >
            <FolderOpen className="w-4 h-4" />
            Projects
          </button>
          <span className="text-white/20">/</span>
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: activeProject.color }}
            />
            <span className="text-white font-medium text-sm">{activeProject.name}</span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">{activeProject.name}</h2>
            {activeProject.description && (
              <p className="text-sm text-white/40 mt-1">{activeProject.description}</p>
            )}
          </div>
          <button
            onClick={() => setRecordingModalOpen(true)}
            className="btn-primary flex items-center gap-2 text-sm flex-shrink-0"
          >
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">Add note</span>
          </button>
        </div>

        {projectNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-surface-2 flex items-center justify-center">
              <Mic className="w-7 h-7 text-white/20" />
            </div>
            <div className="text-center">
              <p className="text-white/50 font-medium">No notes in this project</p>
              <p className="text-white/30 text-sm mt-1">Start capturing ideas for {activeProject.name}</p>
            </div>
            <button onClick={() => setRecordingModalOpen(true)} className="btn-primary text-sm mt-2">
              Record first note
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {projectNotes.map((note) => (
              <NoteCard key={note.id} note={note} layout="list" />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="text-sm text-white/40">{projects.length} projects</p>
        <button
          onClick={() => setShowNewProject(true)}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => {
          const projectNotesList = notes.filter((n) => n.project_id === project.id)
          const recentNote = projectNotesList[0]
          return (
            <button
              key={project.id}
              onClick={() => setActiveProjectId(project.id)}
              className="card-hover text-left group"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${project.color}20` }}
                >
                  <FolderOpen className="w-5 h-5" style={{ color: project.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white text-sm truncate">{project.name}</h3>
                  <p className="text-xs text-white/30">
                    {project.note_count || projectNotesList.length} notes
                  </p>
                </div>
              </div>

              {project.description && (
                <p className="text-xs text-white/40 line-clamp-2 mb-3">{project.description}</p>
              )}

              {recentNote && (
                <div className="bg-surface-3 rounded-xl p-3 mb-3">
                  <p className="text-xs text-white/50 font-medium truncate">{recentNote.title}</p>
                  <p className="text-xs text-white/30 truncate mt-0.5 line-clamp-2">
                    {recentNote.summary ?? recentNote.content}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="text-xs text-white/25">{formatRelativeTime(project.updated_at)}</span>
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ color: project.color, backgroundColor: `${project.color}18` }}
                >
                  Open
                </span>
              </div>
            </button>
          )
        })}

        {/* New project card */}
        <button
          onClick={() => setShowNewProject(true)}
          className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border border-dashed border-white/10 hover:border-brand-500/30 hover:bg-brand-500/5 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-white/5 group-hover:bg-brand-500/15 flex items-center justify-center transition-colors">
            <Plus className="w-5 h-5 text-white/30 group-hover:text-brand-400 transition-colors" />
          </div>
          <p className="text-sm text-white/30 group-hover:text-white/60 font-medium transition-colors">New Project</p>
        </button>
      </div>

      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} />}
    </div>
  )
}
