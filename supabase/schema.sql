-- ============================================================
-- Driim — Supabase schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- Enable pgvector for semantic search
create extension if not exists vector;

-- ----------------------------------------------------------------
-- Profiles (extends auth.users)
-- ----------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------
-- Projects
-- ----------------------------------------------------------------
create table if not exists public.projects (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade not null,
  name        text not null,
  description text,
  color       text default '#6c52ff' not null,
  note_count  integer default 0 not null,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.projects enable row level security;

create policy "Users can CRUD own projects"
  on public.projects for all using (auth.uid() = user_id);

-- ----------------------------------------------------------------
-- Notes
-- ----------------------------------------------------------------
create table if not exists public.notes (
  id             uuid default gen_random_uuid() primary key,
  user_id        uuid references auth.users(id) on delete cascade not null,
  project_id     uuid references public.projects(id) on delete set null,
  title          text not null,
  content        text not null default '',
  type           text check (type in ('voice','text','meeting','upload')) default 'text' not null,
  audio_url      text,
  duration       integer,                 -- seconds
  tags           text[] default '{}',
  summary        text,
  action_items   text[] default '{}',
  key_decisions  text[] default '{}',
  participants   text[] default '{}',
  is_starred     boolean default false,
  embedding      vector(1536),            -- OpenAI text-embedding-3-small
  created_at     timestamptz default now() not null,
  updated_at     timestamptz default now() not null
);

alter table public.notes enable row level security;

create policy "Users can CRUD own notes"
  on public.notes for all using (auth.uid() = user_id);

-- Vector similarity index (IVFFlat — good for ~100k rows)
create index if not exists notes_embedding_idx
  on public.notes using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Full-text search index (fallback / supplemental)
alter table public.notes add column if not exists fts tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(content,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(summary,'')), 'C')
  ) stored;

create index if not exists notes_fts_idx on public.notes using gin(fts);

-- ----------------------------------------------------------------
-- Chat messages
-- ----------------------------------------------------------------
create table if not exists public.chat_messages (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade not null,
  role        text check (role in ('user','assistant')) not null,
  content     text not null,
  created_at  timestamptz default now() not null
);

alter table public.chat_messages enable row level security;

create policy "Users can CRUD own messages"
  on public.chat_messages for all using (auth.uid() = user_id);

-- ----------------------------------------------------------------
-- RPC: semantic similarity search
-- ----------------------------------------------------------------
create or replace function public.match_notes(
  query_embedding vector(1536),
  match_user_id   uuid,
  match_count     int default 5,
  match_threshold float default 0.5
)
returns table (
  id          uuid,
  title       text,
  content     text,
  summary     text,
  type        text,
  tags        text[],
  similarity  float
)
language plpgsql as $$
begin
  return query
  select
    n.id,
    n.title,
    n.content,
    n.summary,
    n.type,
    n.tags,
    1 - (n.embedding <=> query_embedding) as similarity
  from public.notes n
  where
    n.user_id = match_user_id
    and n.embedding is not null
    and 1 - (n.embedding <=> query_embedding) > match_threshold
  order by n.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- ----------------------------------------------------------------
-- RPC: full-text fallback search
-- ----------------------------------------------------------------
create or replace function public.search_notes_fts(
  query_text    text,
  match_user_id uuid,
  match_count   int default 5
)
returns table (
  id       uuid,
  title    text,
  content  text,
  summary  text,
  type     text,
  tags     text[],
  rank     float
)
language plpgsql as $$
begin
  return query
  select
    n.id,
    n.title,
    n.content,
    n.summary,
    n.type,
    n.tags,
    ts_rank(n.fts, plainto_tsquery('english', query_text))::float as rank
  from public.notes n
  where
    n.user_id = match_user_id
    and n.fts @@ plainto_tsquery('english', query_text)
  order by rank desc
  limit match_count;
end;
$$;

-- ----------------------------------------------------------------
-- Storage bucket for audio files
-- ----------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('audio', 'audio', false)
on conflict (id) do nothing;

create policy "Users can upload own audio"
  on storage.objects for insert
  with check (bucket_id = 'audio' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can read own audio"
  on storage.objects for select
  using (bucket_id = 'audio' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can delete own audio"
  on storage.objects for delete
  using (bucket_id = 'audio' and auth.uid()::text = (storage.foldername(name))[1]);
