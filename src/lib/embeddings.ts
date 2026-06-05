import OpenAI from 'openai'

let openaiClient: OpenAI | null = null

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    if (!apiKey) throw new Error('VITE_OPENAI_API_KEY not set')
    openaiClient = new OpenAI({ apiKey, dangerouslyAllowBrowser: true })
  }
  return openaiClient
}

export const isEmbeddingConfigured = (): boolean =>
  Boolean(import.meta.env.VITE_OPENAI_API_KEY)

/**
 * Generate a 1536-dim embedding for a text string.
 * Returns null if the OpenAI key is not configured.
 */
export async function embedText(text: string): Promise<number[] | null> {
  if (!isEmbeddingConfigured()) return null
  try {
    const openai = getOpenAI()
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000), // stay within token limits
    })
    return response.data[0].embedding
  } catch {
    return null
  }
}

/**
 * Combine title + content + tags into a single string for embedding.
 */
export function buildNoteText(title: string, content: string, tags: string[]): string {
  return [title, content, tags.join(' ')].filter(Boolean).join('\n\n')
}
