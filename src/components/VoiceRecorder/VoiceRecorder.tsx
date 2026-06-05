import { Mic, Square, Pause, Play, X, Check, Loader2, Sparkles } from 'lucide-react'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { cn, formatDuration, generateId } from '@/lib/utils'
import { transcribeAudio, isWhisperConfigured } from '@/lib/whisper'
import { enrichNote, isClaudeConfigured } from '@/lib/claude'
import { createNote, uploadAudio } from '@/lib/api/notes'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { Note } from '@/types'
import toast from 'react-hot-toast'

type RecorderState = 'idle' | 'recording' | 'paused' | 'transcribing' | 'enriching' | 'done'

export function VoiceRecorder() {
  const { recordingModalOpen, setRecordingModalOpen, addNote, activeProjectId, user } = useAppStore()
  const [state, setState] = useState<RecorderState>('idle')
  const [duration, setDuration] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [transcript, setTranscript] = useState('')
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [waveHeights, setWaveHeights] = useState<number[]>(Array(20).fill(20))
  const [statusLabel, setStatusLabel] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const waveIntervalRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const blobRef = useRef<Blob | null>(null)

  const startWave = useCallback(() => {
    waveIntervalRef.current = window.setInterval(() => {
      setWaveHeights(Array.from({ length: 20 }, () => 10 + Math.random() * 70))
    }, 120)
  }, [])

  const stopWave = useCallback(() => {
    if (waveIntervalRef.current) clearInterval(waveIntervalRef.current)
    setWaveHeights(Array(20).fill(20))
  }, [])

  const startTimer = useCallback(() => {
    timerRef.current = window.setInterval(() => setDuration((d) => d + 1), 1000)
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
  }, [])

  const cleanup = useCallback(() => {
    stopTimer()
    stopWave()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    audioContextRef.current?.close()
    audioContextRef.current = null
  }, [stopTimer, stopWave])

  useEffect(() => {
    if (!recordingModalOpen) {
      cleanup()
      setState('idle')
      setDuration(0)
      setAudioBlob(null)
      setTranscript('')
      setTitle('')
      setTags([])
      setTagInput('')
      setStatusLabel('')
      blobRef.current = null
    }
  }, [recordingModalOpen, cleanup])

  useEffect(() => () => cleanup(), [cleanup])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioCtx = new AudioContext()
      audioContextRef.current = audioCtx
      const src = audioCtx.createMediaStreamSource(stream)
      src.connect(audioCtx.createAnalyser())

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm'
      const recorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType })
        blobRef.current = blob
        setAudioBlob(blob)
      }

      recorder.start(250)
      setState('recording')
      setDuration(0)
      startTimer()
      startWave()
    } catch {
      toast.error('Microphone access denied.')
    }
  }

  const pauseRecording = () => {
    mediaRecorderRef.current?.pause()
    setState('paused')
    stopTimer()
    stopWave()
  }

  const resumeRecording = () => {
    mediaRecorderRef.current?.resume()
    setState('recording')
    startTimer()
    startWave()
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    cleanup()
    processAudio()
  }

  const processAudio = async () => {
    // Wait a tick for onstop to fire and set blobRef
    await new Promise((r) => setTimeout(r, 100))

    const blob = blobRef.current
    if (!blob) {
      setState('done')
      setTitle('Voice note')
      return
    }

    if (isWhisperConfigured()) {
      try {
        setState('transcribing')
        setStatusLabel('Transcribing with Whisper…')
        const text = await transcribeAudio(blob)
        setTranscript(text)

        if (isClaudeConfigured()) {
          setState('enriching')
          setStatusLabel('Generating title & tags with Claude…')
          const enriched = await enrichNote(text, 'voice')
          setTitle(enriched.title)
          setTags(enriched.tags)
        } else {
          setTitle('Voice note — ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))
        }
      } catch (err) {
        toast.error('Transcription failed — you can edit the text manually.')
        setTitle('Voice note')
      }
    } else {
      // Demo mode: mock transcription
      await new Promise((r) => setTimeout(r, 1800))
      setTranscript(
        'Demo transcription — add VITE_OPENAI_API_KEY to .env to enable real Whisper transcription. ' +
        'Your audio was recorded and is ready to be processed.'
      )
      setTitle('Voice note — ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))
    }

    setState('done')
    setStatusLabel('')
  }

  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, '-')
    if (t && !tags.includes(t)) setTags([...tags, t])
    setTagInput('')
  }

  const saveNote = async () => {
    if (!transcript.trim()) return

    const noteId = generateId()
    const noteData: Omit<Note, 'id' | 'created_at' | 'updated_at'> = {
      user_id: user?.id ?? 'demo',
      project_id: activeProjectId ?? undefined,
      title: title || 'Untitled voice note',
      content: transcript,
      type: 'voice',
      duration,
      tags,
      summary: transcript.slice(0, 140),
      is_starred: false,
    }

    if (user && isSupabaseConfigured()) {
      try {
        // Upload audio to Supabase Storage
        let audioUrl: string | undefined
        if (audioBlob) {
          audioUrl = await uploadAudio(user.id, audioBlob, noteId).catch(() => undefined)
        }

        const saved = await createNote({ ...noteData, audio_url: audioUrl })
        addNote(saved)
        toast.success('Voice note saved!')
      } catch {
        toast.error('Failed to save to cloud — saved locally.')
        addNote({ id: noteId, ...noteData, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      }
    } else {
      addNote({ id: noteId, ...noteData, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      toast.success('Voice note saved!')
    }

    setRecordingModalOpen(false)
  }

  if (!recordingModalOpen) return null

  const isProcessing = state === 'transcribing' || state === 'enriching'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => !isProcessing && state === 'idle' && setRecordingModalOpen(false)}
      />

      <div className="relative w-full max-w-md bg-surface-2 rounded-3xl border border-white/10 shadow-2xl animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4">
          <h2 className="font-semibold text-white text-lg">
            {state === 'idle' && 'New Voice Note'}
            {state === 'recording' && 'Recording…'}
            {state === 'paused' && 'Paused'}
            {isProcessing && 'Processing…'}
            {state === 'done' && 'Review & Save'}
          </h2>
          {!isProcessing && (
            <button
              onClick={() => setRecordingModalOpen(false)}
              className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="px-6 pb-6 space-y-5">
          {/* Waveform / processing area */}
          {state !== 'done' && (
            <div className="bg-surface-3 rounded-2xl p-6 flex flex-col items-center gap-4">
              {isProcessing ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-14 h-14">
                    <Loader2 className="w-14 h-14 text-brand-400/20 animate-spin absolute" />
                    <div className="w-14 h-14 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-brand-400" />
                    </div>
                  </div>
                  <p className="text-sm text-white/50 text-center">{statusLabel}</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-0.5 h-16 w-full px-2">
                    {waveHeights.map((h, i) => (
                      <div
                        key={i}
                        className={cn(
                          'flex-1 rounded-full transition-all',
                          state === 'recording' ? 'bg-brand-400 duration-100' : 'bg-white/15'
                        )}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <div className={cn('font-mono text-3xl font-bold', state === 'recording' ? 'text-white' : 'text-white/30')}>
                    {formatDuration(duration)}
                  </div>
                  {state === 'recording' && (
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-accent-red animate-pulse" />
                      <span className="text-xs text-white/50 font-medium">LIVE</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Transcript + metadata review */}
          {state === 'done' && (
            <div className="space-y-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note title…"
                className="input-base text-sm font-medium"
              />
              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Transcript…"
                className="input-base text-sm resize-none"
                rows={4}
              />
              {/* Tags */}
              <div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {tags.map((tag) => (
                    <span key={tag} className="tag-brand flex items-center gap-1">
                      #{tag}
                      <button
                        onClick={() => setTags(tags.filter((t) => t !== tag))}
                        className="hover:text-accent-red transition-colors"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }}
                  placeholder="Add tag and press Enter…"
                  className="input-base text-xs py-2"
                />
              </div>
              {isClaudeConfigured() && tags.length > 0 && (
                <p className="text-xs text-brand-400/60 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Tags & title generated by Claude
                </p>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            {state === 'idle' && (
              <button
                onClick={startRecording}
                className="w-16 h-16 rounded-full bg-brand-500 hover:bg-brand-600 flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-brand-500/25"
              >
                <Mic className="w-7 h-7 text-white" />
              </button>
            )}

            {(state === 'recording' || state === 'paused') && (
              <div className="flex items-center gap-4">
                <button
                  onClick={state === 'recording' ? pauseRecording : resumeRecording}
                  className="w-12 h-12 rounded-full bg-surface-4 hover:bg-white/10 flex items-center justify-center transition-all active:scale-95"
                >
                  {state === 'recording' ? <Pause className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white ml-0.5" />}
                </button>
                <button
                  onClick={stopRecording}
                  className="w-16 h-16 rounded-full bg-accent-red hover:bg-red-500 flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-red-500/20"
                >
                  <Square className="w-6 h-6 text-white fill-white" />
                </button>
              </div>
            )}

            {state === 'done' && (
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => { setState('idle'); setDuration(0); setAudioBlob(null); setTranscript(''); blobRef.current = null }}
                  className="btn-ghost flex-1 text-sm"
                >
                  Re-record
                </button>
                <button
                  onClick={saveNote}
                  disabled={!transcript.trim()}
                  className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
                >
                  <Check className="w-4 h-4" />
                  Save Note
                </button>
              </div>
            )}
          </div>

          {state === 'idle' && (
            <p className="text-center text-xs text-white/30">
              {isWhisperConfigured()
                ? 'Tap the mic to record. Whisper will transcribe automatically.'
                : 'Tap the mic to start. Add VITE_OPENAI_API_KEY for real transcription.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
