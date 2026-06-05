---
name: project-driim
description: Driim — personal AI-powered second brain app, Phase 2 complete
metadata:
  type: project
---

Driim is a full-stack React + Tailwind web app at /Users/santiagoarrieta/Documents/Driim.

**Stack:**
- Vite + React 18 + TypeScript
- Tailwind CSS 3 with custom dark theme
- Zustand (persisted store with demo data)
- React Router DOM + react-hot-toast
- @anthropic-ai/sdk (Claude API, streaming)
- openai (Whisper + text-embedding-3-small)
- @supabase/supabase-js (lazy client via Proxy — safe when keys absent)
- Node via nvm at ~/.nvm/versions/node/v24.16.0/

**Dev server:** `export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh" && npm run dev`
Launch config at `.claude/launch.json` (uses full node path).

**Phase 1 (UI — complete):**
- Onboarding (5 steps), Dashboard, All Notes (search/filter/grid/list), Note Detail
- Voice Recorder modal, Projects view, Meetings upload, Ask Claude panel, Settings

**Phase 2 (APIs — complete):**
- `src/lib/whisper.ts` — real Whisper API (transcribeAudio, transcribeFile)
- `src/lib/embeddings.ts` — OpenAI text-embedding-3-small for pgvector
- `src/lib/claude.ts` — Claude Sonnet 4.6, streaming, RAG pipeline (vector → FTS → local keyword fallback), enrichNote() for auto title/tags/summary/action-items
- `src/lib/supabase.ts` — lazy Proxy client (safe with empty keys)
- `src/lib/api/notes.ts` — Supabase CRUD + audio upload to Storage + embedding on create
- `src/lib/api/projects.ts` — Supabase CRUD
- `src/lib/api/auth.ts` — email/password + Google OAuth + signOut
- `src/components/Auth/AuthPage.tsx` — login/signup UI with demo mode bypass
- `supabase/schema.sql` — full schema: profiles, projects, notes (vector(1536)), chat_messages, match_notes() RPC, search_notes_fts() RPC, Storage bucket policies

**Supabase schema key points:**
- pgvector extension required
- `notes.embedding vector(1536)` with IVFFlat index
- `notes.fts tsvector` generated column for full-text search
- Storage bucket "audio" with per-user policies

**Behavior with missing keys:**
- No Supabase → demo mode (local Zustand state, no auth gate)
- No OpenAI → mock transcription (setTimeout + dummy text)
- No Anthropic → demo Claude response (shows note summaries, prompts to add key)

**What's needed next (Phase 3):**
- Code splitting (bundle is 642KB — lazy import OpenAI/Anthropic SDKs)
- PWA (service worker, offline support, install prompt)
- Mobile voice recorder with background audio
- Knowledge graph visualization
- Vercel deployment config

**Why:** User wants a personal second brain with voice capture and AI context.
