import { LayoutGrid, List, Search, SlidersHorizontal, Plus, Mic } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { NoteCard } from './NoteCard'
import { NoteDetail } from './NoteDetail'
import { cn } from '@/lib/utils'

export function NotesView() {
  const { notes, activeNoteId, setRecordingModalOpen } = useAppStore()
  const [layout, setLayout] = useState<'grid' | 'list'>('list')
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const filtered = notes.filter((note) => {
    const matchesSearch =
      !search ||
      note.title.toLowerCase().includes(search.toLowerCase()) ||
      note.content.toLowerCase().includes(search.toLowerCase()) ||
      note.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
    const matchesType = filterType === 'all' || note.type === filterType
    return matchesSearch && matchesType
  })

  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null

  if (activeNote) {
    return (
      <div className="h-full">
        <NoteDetail note={activeNote} />
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes…"
            className="input-base pl-10 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-surface-2 rounded-xl p-1 gap-0.5">
            {(['all', 'voice', 'text', 'meeting'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  filterType === type
                    ? 'bg-brand-500/20 text-brand-300'
                    : 'text-white/40 hover:text-white/70'
                )}
              >
                {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center bg-surface-2 rounded-xl p-1">
            <button
              onClick={() => setLayout('list')}
              className={cn(
                'p-1.5 rounded-lg transition-all',
                layout === 'list' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white/60'
              )}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setLayout('grid')}
              className={cn(
                'p-1.5 rounded-lg transition-all',
                layout === 'grid' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white/60'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => setRecordingModalOpen(true)}
            className="btn-primary flex items-center gap-2 text-sm px-4 py-2"
          >
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">Record</span>
          </button>
        </div>
      </div>

      {/* Count */}
      <p className="text-xs text-white/30">
        {filtered.length} {filtered.length === 1 ? 'note' : 'notes'}
        {search && ` matching "${search}"`}
      </p>

      {/* Notes */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-16 h-16 rounded-2xl bg-surface-2 flex items-center justify-center">
            <Mic className="w-7 h-7 text-white/20" />
          </div>
          <div className="text-center">
            <p className="text-white/50 font-medium">No notes found</p>
            <p className="text-white/30 text-sm mt-1">
              {search ? 'Try a different search term' : 'Record your first voice note to get started'}
            </p>
          </div>
          {!search && (
            <button onClick={() => setRecordingModalOpen(true)} className="btn-primary text-sm mt-2">
              Start recording
            </button>
          )}
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note) => (
            <NoteCard key={note.id} note={note} layout="grid" />
          ))}
        </div>
      ) : (
        <div className="space-y-0.5">
          {filtered.map((note) => (
            <NoteCard key={note.id} note={note} layout="list" />
          ))}
        </div>
      )}
    </div>
  )
}
