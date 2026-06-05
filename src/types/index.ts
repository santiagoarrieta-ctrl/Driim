export type ThemeMode = 'dark' | 'light'

export interface User {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  created_at: string
}

export interface Project {
  id: string
  user_id: string
  name: string
  description?: string
  color: string
  icon?: string
  note_count: number
  created_at: string
  updated_at: string
}

export type NoteType = 'voice' | 'text' | 'meeting' | 'upload'

export interface Note {
  id: string
  user_id: string
  project_id?: string
  title: string
  content: string
  type: NoteType
  audio_url?: string
  duration?: number
  tags: string[]
  summary?: string
  action_items?: string[]
  key_decisions?: string[]
  participants?: string[]
  is_starred: boolean
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface RecordingState {
  isRecording: boolean
  isPaused: boolean
  duration: number
  audioBlob?: Blob
  audioUrl?: string
}

export interface ViewMode {
  layout: 'grid' | 'list'
}

export type SidebarSection = 'dashboard' | 'notes' | 'projects' | 'meetings' | 'settings'
