import { Upload, Video, Loader2, CheckCircle, FileAudio, Sparkles } from 'lucide-react'
import { useState, useRef } from 'react'
import { useAppStore } from '@/lib/store'
import { NoteCard } from '@/components/Notes/NoteCard'
import { NoteDetail } from '@/components/Notes/NoteDetail'
import { transcribeFile, isWhisperConfigured } from '@/lib/whisper'
import { enrichNote, isClaudeConfigured } from '@/lib/claude'
import { createNote, uploadAudio } from '@/lib/api/notes'
import { isSupabaseConfigured } from '@/lib/supabase'
import { generateId } from '@/lib/utils'
import type { Note } from '@/types'
import toast from 'react-hot-toast'

type UploadState = 'idle' | 'uploading' | 'transcribing' | 'enriching' | 'done'

const STEP_LABELS: Record<UploadState, string> = {
  idle: '',
  uploading: 'Uploading file…',
  transcribing: 'Transcribing with Whisper AI…',
  enriching: 'Extracting action items with Claude…',
  done: 'Done!',
}

export function MeetingsView() {
  const { notes, activeNoteId, addNote, user } = useAppStore()
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [progress, setProgress] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const meetingNotes = notes.filter((n) => n.type === 'meeting')
  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null

  const processFile = async (file: File) => {
    const MAX_SIZE = 25 * 1024 * 1024 // 25 MB (Whisper API limit)
    if (file.size > MAX_SIZE && !isWhisperConfigured()) {
      toast.error('File too large for demo mode. Max 25 MB.')
      return
    }

    setUploadState('uploading')
    setProgress(0)

    // Animate upload bar
    const uploadInterval = window.setInterval(() => {
      setProgress((p) => (p >= 95 ? 95 : p + 6))
    }, 100)

    let transcript = ''
    let audioUrl: string | undefined

    try {
      // Upload to Supabase Storage (if configured)
      if (user && isSupabaseConfigured()) {
        const blob = new Blob([await file.arrayBuffer()], { type: file.type })
        const tempId = generateId()
        audioUrl = await uploadAudio(user.id, blob, tempId).catch(() => undefined)
      }

      clearInterval(uploadInterval)
      setProgress(100)

      if (isWhisperConfigured()) {
        setUploadState('transcribing')
        transcript = await transcribeFile(file)
      } else {
        // Demo transcript
        await new Promise((r) => setTimeout(r, 2000))
        transcript =
          'Demo meeting transcript. Add VITE_OPENAI_API_KEY to enable real Whisper transcription. ' +
          'This recording would be automatically transcribed and summarized by AI.'
      }

      let enriched = {
        title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
        summary: '',
        tags: ['meeting'],
        action_items: [] as string[],
        key_decisions: [] as string[],
        participants: [] as string[],
      }

      if (isClaudeConfigured()) {
        setUploadState('enriching')
        const raw = await enrichNote(transcript, 'meeting')
        enriched = { ...enriched, ...raw }
      } else if (!isWhisperConfigured()) {
        // Demo enrichment
        await new Promise((r) => setTimeout(r, 1000))
        enriched = {
          title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
          summary: 'Team sync covering project updates, timelines, and next steps.',
          tags: ['meeting', 'team', 'planning'],
          action_items: ['Update project board', 'Send follow-up email', 'Schedule next meeting'],
          key_decisions: ['Timeline extended by one week', 'New priority: mobile launch'],
          participants: ['Santiago', 'Team'],
        }
      }

      const noteData: Omit<Note, 'id' | 'created_at' | 'updated_at'> = {
        user_id: user?.id ?? 'demo',
        title: enriched.title,
        content: transcript,
        type: 'meeting',
        audio_url: audioUrl,
        tags: enriched.tags,
        summary: enriched.summary,
        action_items: enriched.action_items,
        key_decisions: enriched.key_decisions,
        participants: enriched.participants,
        is_starred: false,
      }

      let saved: Note
      if (user && isSupabaseConfigured()) {
        saved = await createNote(noteData)
      } else {
        saved = { id: generateId(), ...noteData, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      }

      addNote(saved)
      setUploadState('done')
      toast.success('Meeting transcribed and saved!')

      setTimeout(() => { setUploadState('idle'); setProgress(0) }, 3000)
    } catch (err) {
      clearInterval(uploadInterval)
      toast.error(err instanceof Error ? err.message : 'Processing failed.')
      setUploadState('idle')
      setProgress(0)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && (file.type.startsWith('audio/') || file.type.startsWith('video/'))) {
      processFile(file)
    } else {
      toast.error('Please drop an audio or video file.')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = '' // reset so same file can be re-selected
  }

  if (activeNote?.type === 'meeting') {
    return <NoteDetail note={activeNote} />
  }

  const isProcessing = uploadState === 'uploading' || uploadState === 'transcribing' || uploadState === 'enriching'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Upload area */}
      <div
        onDragOver={(e) => { e.preventDefault(); if (!isProcessing) setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
          dragOver
            ? 'border-brand-500/60 bg-brand-500/5'
            : isProcessing || uploadState === 'done'
            ? 'border-white/10 bg-surface-2'
            : 'border-white/10 bg-surface-2 hover:border-white/20 hover:bg-surface-3 cursor-pointer'
        }`}
        onClick={() => uploadState === 'idle' && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {uploadState === 'idle' && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-accent-yellow/10 flex items-center justify-center">
              <Upload className="w-7 h-7 text-accent-yellow" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg mb-1">Upload Meeting Recording</p>
              <p className="text-white/40 text-sm">Drag & drop or click · MP4, MOV, MP3, M4A, WAV</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              <span className="text-xs text-white/30 flex items-center gap-1">
                {isWhisperConfigured() ? (
                  <><span className="w-1.5 h-1.5 rounded-full bg-accent-green" />Whisper transcription enabled</>
                ) : (
                  <><span className="w-1.5 h-1.5 rounded-full bg-white/20" />Demo mode — add API key for real transcription</>
                )}
              </span>
              {isClaudeConfigured() && (
                <span className="text-xs text-brand-400/70 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />Claude enrichment enabled
                </span>
              )}
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-16 h-16">
              <Loader2 className="w-16 h-16 text-brand-400/20 animate-spin absolute" />
              <div className="w-16 h-16 flex items-center justify-center">
                {uploadState === 'uploading' ? (
                  <Upload className="w-7 h-7 text-brand-400" />
                ) : uploadState === 'transcribing' ? (
                  <FileAudio className="w-7 h-7 text-brand-400" />
                ) : (
                  <Sparkles className="w-7 h-7 text-brand-400" />
                )}
              </div>
            </div>
            <div>
              <p className="text-white font-semibold">{STEP_LABELS[uploadState]}</p>
              <p className="text-white/40 text-sm mt-1">This may take a minute for long recordings</p>
            </div>
            {uploadState === 'uploading' && (
              <div className="w-full max-w-xs bg-surface-3 rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-brand-400 transition-all duration-200" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        )}

        {uploadState === 'done' && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-accent-green/10 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-accent-green" />
            </div>
            <div>
              <p className="text-white font-semibold">Saved to your notes!</p>
              <p className="text-white/40 text-sm mt-1">Scroll down to view the transcript</p>
            </div>
          </div>
        )}
      </div>

      {/* Supported platforms */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {['Zoom', 'Google Meet', 'Microsoft Teams', 'Loom', 'Riverside', 'Fathom'].map((p) => (
          <span key={p} className="tag text-xs">{p}</span>
        ))}
      </div>

      {/* Past meetings */}
      {meetingNotes.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">
            Past Meetings ({meetingNotes.length})
          </h3>
          <div className="space-y-1">
            {meetingNotes.map((note) => (
              <NoteCard key={note.id} note={note} layout="list" />
            ))}
          </div>
        </div>
      )}

      {meetingNotes.length === 0 && uploadState === 'idle' && (
        <div className="text-center py-6">
          <Video className="w-8 h-8 text-white/15 mx-auto mb-3" />
          <p className="text-white/30 text-sm">No meetings yet. Upload your first recording above.</p>
        </div>
      )}
    </div>
  )
}
