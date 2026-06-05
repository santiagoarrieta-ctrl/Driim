import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const isSupabaseConfigured = (): boolean =>
  supabaseUrl.length > 0 && supabaseAnonKey.length > 0

// Lazy singleton — never constructed when keys are missing
let _client: SupabaseClient | null = null

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!_client) {
      if (!isSupabaseConfigured()) {
        // Return a no-op so callers that check isSupabaseConfigured() first
        // won't crash, but callers that bypass the guard get a clear error.
        if (prop === 'auth') {
          return {
            getSession: async () => ({ data: { session: null }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
            signInWithPassword: async () => { throw new Error('Supabase not configured') },
            signUp: async () => { throw new Error('Supabase not configured') },
            signInWithOAuth: async () => { throw new Error('Supabase not configured') },
            signOut: async () => ({ error: null }),
            getUser: async () => ({ data: { user: null }, error: null }),
          }
        }
        return () => Promise.resolve({ data: null, error: new Error('Supabase not configured') })
      }
      _client = createClient(supabaseUrl, supabaseAnonKey)
    }
    return (_client as unknown as Record<string | symbol, unknown>)[prop]
  },
})
