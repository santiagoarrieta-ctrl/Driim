import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { embedText, buildNoteText } from '@/lib/embeddings'
import type { Note } from '@/types'

function dbRowToNote(row: Record<string, unknown>): Note {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    project_id: (row.project_id as string) ?? undefined,
    title: row.title as string,
    content: row.content as string,
    type: row.type as Note['type'],
    audio_url: (row.audio_url as string) ?? undefined,
    duration: (row.duration as number) ?? undefined,
    tags: (row.tags as string[]) ?? [],
    summary: (row.summary as string) ?? undefined,
    action_items: (row.action_items as string[]) ?? undefined,
    key_decisions: (row.key_decisions as string[]) ?? undefined,
    participants: (row.participants as string[]) ?? undefined,
    is_starred: (row.is_starred as boolean) ?? false,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  }
}

export async function fetchNotes(userId: string): Promise<Note[]> {
  if (!isSupabaseConfigured()) return []
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(dbRowToNote)
}

export async function createNote(note: Omit<Note, 'id' | 'created_at' | 'updated_at'>): Promise<Note> {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured')

  // Generate embedding for semantic search
  const embeddingText = buildNoteText(note.title, note.content, note.tags)
  const embedding = await embedText(embeddingText)

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: note.user_id,
      project_id: note.project_id ?? null,
      title: note.title,
      content: note.content,
      type: note.type,
      audio_url: note.audio_url ?? null,
      duration: note.duration ?? null,
      tags: note.tags,
      summary: note.summary ?? null,
      action_items: note.action_items ?? [],
      key_decisions: note.key_decisions ?? [],
      participants: note.participants ?? [],
      is_starred: note.is_starred ?? false,
      embedding,
    })
    .select()
    .single()

  if (error) throw error
  return dbRowToNote(data)
}

export async function updateNote(id: string, updates: Partial<Note>): Promise<void> {
  if (!isSupabaseConfigured()) return

  const payload: Record<string, unknown> = { ...updates, updated_at: new Date().toISOString() }

  // Re-embed if content or title changed
  if (updates.content || updates.title) {
    // We don't have the full note here — embedding update is best-effort
    if (updates.title && updates.content) {
      const embedding = await embedText(buildNoteText(updates.title, updates.content, updates.tags ?? []))
      if (embedding) payload.embedding = embedding
    }
  }

  const { error } = await supabase.from('notes').update(payload).eq('id', id)
  if (error) throw error
}

export async function deleteNote(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return
  const { error } = await supabase.from('notes').delete().eq('id', id)
  if (error) throw error
}

export async function uploadAudio(userId: string, blob: Blob, noteId: string): Promise<string> {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured')
  const ext = blob.type.includes('webm') ? 'webm' : 'mp4'
  const path = `${userId}/${noteId}.${ext}`
  const { error } = await supabase.storage.from('audio').upload(path, blob, { upsert: true })
  if (error) throw error
  const { data } = supabase.storage.from('audio').getPublicUrl(path)
  return data.publicUrl
}
