import OpenAI from 'openai'

let openaiClient: OpenAI | null = null

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    if (!apiKey) throw new Error('VITE_OPENAI_API_KEY not set')
    openaiClient = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true,
    })
  }
  return openaiClient
}

export const isWhisperConfigured = (): boolean =>
  Boolean(import.meta.env.VITE_OPENAI_API_KEY)

/**
 * Transcribe an audio Blob using Whisper API.
 * Returns the transcript text, or throws on failure.
 */
export async function transcribeAudio(blob: Blob, filename = 'recording.webm'): Promise<string> {
  const openai = getOpenAI()

  const file = new File([blob], filename, { type: blob.type || 'audio/webm' })

  const response = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    response_format: 'text',
  })

  // whisper-1 with response_format:'text' returns a plain string
  return (response as unknown as string).trim()
}

/**
 * Generate a URL for uploading and transcribing large files (>25MB).
 * For now this is a thin wrapper that just uses the same endpoint.
 */
export async function transcribeFile(file: File): Promise<string> {
  const openai = getOpenAI()

  const response = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    response_format: 'verbose_json',
  })

  // verbose_json includes segments, language, duration etc.
  return (response as { text: string }).text.trim()
}
