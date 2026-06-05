import Anthropic from '@anthropic-ai/sdk'
import { supabase, isSupabaseConfigured } from './supabase'
import { embedText } from './embeddings'
import type { Note } from '@/types'

let client: Anthropic | null = null

function getAnthropic(): Anthropic {
  if (!client) {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY
    if (!apiKey) throw new Error('VITE_ANTHROPIC_API_KEY not set')
    client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true,
    })
  }
  return client
}

export const isClaudeConfigured = (): boolean =>
  Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)

// ---------------------------------------------------------------
// RAG: retrieve relevant notes for a query
// ---------------------------------------------------------------

interface RetrievedNote {
  id: string
  title: string
  content: string
  summary: string | null
  type: string
  tags: string[]
  similarity?: number
}

export async function retrieveRelevantNotes(
  query: string,
  userId: string,
  localNotes: Note[]
): Promise<RetrievedNote[]> {
  // 1. Try vector search if Supabase + embeddings are configured
  if (isSupabaseConfigured() && isClaudeConfigured()) {
    try {
      const queryEmbedding = await embedText(query)
      if (queryEmbedding) {
        const { data, error } = await supabase.rpc('match_notes', {
          query_embedding: queryEmbedding,
          match_user_id: userId,
          match_count: 6,
          match_threshold: 0.35,
        })
        if (!error && data && data.length > 0) return data as RetrievedNote[]
      }

      // 2. Fall back to full-text search in Supabase
      const { data: ftsData } = await supabase.rpc('search_notes_fts', {
        query_text: query,
        match_user_id: userId,
        match_count: 6,
      })
      if (ftsData && ftsData.length > 0) return ftsData as RetrievedNote[]
    } catch {
      // fall through to local search
    }
  }

  // 3. Local keyword search (demo mode / no Supabase)
  const queryWords = query.toLowerCase().split(/\s+/)
  const scored = localNotes.map((n) => {
    const text = `${n.title} ${n.content} ${n.tags.join(' ')} ${n.summary ?? ''}`.toLowerCase()
    const score = queryWords.filter((w) => text.includes(w)).length
    return { note: n, score }
  })
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ note }) => ({
      id: note.id,
      title: note.title,
      content: note.content.slice(0, 600),
      summary: note.summary ?? null,
      type: note.type,
      tags: note.tags,
    }))
}

function buildSystemPrompt(notes: RetrievedNote[], totalNotes: number): string {
  const contextBlock = notes.length > 0
    ? notes
        .map(
          (n, i) =>
            `[${i + 1}] ${n.type.toUpperCase()} — "${n.title}"\n` +
            (n.summary ? `Summary: ${n.summary}\n` : '') +
            `Content: ${n.content.slice(0, 500)}\n` +
            (n.tags.length ? `Tags: ${n.tags.join(', ')}` : '')
        )
        .join('\n\n---\n\n')
    : 'No directly relevant notes found — answer from general knowledge.'

  return `You are the user's personal AI second brain assistant. You have access to their private notes, voice memos, and meeting transcripts.

RELEVANT NOTES (${notes.length} of ${totalNotes} total):
${contextBlock}

INSTRUCTIONS:
- Ground your answers in the notes above when relevant.
- Be concise, specific, and actionable.
- If asked to extract action items or decisions, use bullet points.
- If you reference a note, mention its title in your answer.
- If the notes don't contain the answer, say so and offer what you know generally.`
}

// ---------------------------------------------------------------
// Main chat function
// ---------------------------------------------------------------

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function askClaude(
  messages: ChatMessage[],
  query: string,
  userId: string,
  localNotes: Note[],
  onChunk?: (chunk: string) => void
): Promise<string> {
  const anthropic = getAnthropic()

  const relevantNotes = await retrieveRelevantNotes(query, userId, localNotes)
  const systemPrompt = buildSystemPrompt(relevantNotes, localNotes.length)

  const history = messages.slice(-12) // keep last 12 messages for context window

  if (onChunk) {
    // Streaming mode
    let fullText = ''
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: query },
      ],
    })
    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        fullText += event.delta.text
        onChunk(event.delta.text)
      }
    }
    return fullText
  }

  // Non-streaming fallback
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: query },
    ],
  })

  return response.content[0].type === 'text' ? response.content[0].text : ''
}

// ---------------------------------------------------------------
// Auto-enrich a note: generate title, summary, and tags
// ---------------------------------------------------------------

export interface NoteEnrichment {
  title: string
  summary: string
  tags: string[]
  action_items?: string[]
  key_decisions?: string[]
  participants?: string[]
}

export async function enrichNote(
  transcript: string,
  type: 'voice' | 'meeting' | 'text' = 'voice'
): Promise<NoteEnrichment> {
  const anthropic = getAnthropic()

  const isMeeting = type === 'meeting'

  const prompt = isMeeting
    ? `Analyze this meeting transcript and return a JSON object with:
- "title": short descriptive title (max 8 words)
- "summary": 1-2 sentence summary
- "tags": array of 3-5 lowercase keyword tags
- "action_items": array of action items as strings
- "key_decisions": array of key decisions as strings
- "participants": array of participant names mentioned (first names only)

Transcript:
${transcript.slice(0, 4000)}

Return ONLY valid JSON, no markdown.`
    : `Analyze this voice note transcript and return a JSON object with:
- "title": short descriptive title (max 8 words)
- "summary": 1 sentence summary
- "tags": array of 3-5 lowercase keyword tags

Transcript:
${transcript.slice(0, 4000)}

Return ONLY valid JSON, no markdown.`

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  try {
    const parsed = JSON.parse(text)
    return {
      title: parsed.title ?? 'Untitled note',
      summary: parsed.summary ?? '',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      action_items: parsed.action_items,
      key_decisions: parsed.key_decisions,
      participants: parsed.participants,
    }
  } catch {
    return { title: 'Voice note', summary: '', tags: [] }
  }
}
