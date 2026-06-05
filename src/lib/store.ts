import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Note, Project, User, ThemeMode, SidebarSection, ChatMessage } from '@/types'

interface AppState {
  // Auth
  user: User | null
  setUser: (user: User | null) => void

  // Theme
  theme: ThemeMode
  toggleTheme: () => void

  // Navigation
  activeSection: SidebarSection
  setActiveSection: (section: SidebarSection) => void
  activeProjectId: string | null
  setActiveProjectId: (id: string | null) => void
  activeNoteId: string | null
  setActiveNoteId: (id: string | null) => void

  // Sidebar
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void

  // Notes
  notes: Note[]
  setNotes: (notes: Note[]) => void
  addNote: (note: Note) => void
  updateNote: (id: string, updates: Partial<Note>) => void
  deleteNote: (id: string) => void

  // Projects
  projects: Project[]
  setProjects: (projects: Project[]) => void
  addProject: (project: Project) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void

  // AI Chat
  chatMessages: ChatMessage[]
  addChatMessage: (message: ChatMessage) => void
  updateLastMessage: (content: string) => void
  clearChat: () => void

  // Recording modal
  recordingModalOpen: boolean
  setRecordingModalOpen: (open: boolean) => void

  // Onboarding
  onboardingComplete: boolean
  setOnboardingComplete: (complete: boolean) => void
}

const DEMO_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    user_id: 'demo',
    name: 'Work',
    description: 'Professional notes, meetings, and ideas',
    color: '#6c52ff',
    note_count: 3,
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  {
    id: 'proj-2',
    user_id: 'demo',
    name: 'Personal Ideas',
    description: 'Random thoughts and creative sparks',
    color: '#34d399',
    note_count: 2,
    created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'proj-3',
    user_id: 'demo',
    name: 'Meeting Notes',
    description: 'Transcripts and summaries from calls',
    color: '#fbbf24',
    note_count: 1,
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
]

const DEMO_NOTES: Note[] = [
  {
    id: 'note-1',
    user_id: 'demo',
    project_id: 'proj-1',
    title: 'Q4 product roadmap ideas',
    content:
      'We need to prioritize the mobile app redesign before the holiday season. Key areas: onboarding flow needs simplification, push notifications are broken on Android 14, and the search feature is too slow on large datasets. Also discussed potential AI-powered smart suggestions for the dashboard.',
    type: 'voice',
    duration: 142,
    tags: ['product', 'roadmap', 'mobile', 'Q4'],
    summary: 'Product roadmap planning focused on mobile improvements and AI features for Q4.',
    is_starred: true,
    created_at: new Date(Date.now() - 1 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 3600000).toISOString(),
  },
  {
    id: 'note-2',
    user_id: 'demo',
    project_id: 'proj-2',
    title: 'Idea: habit tracker with AI coach',
    content:
      "What if a habit tracker could actually understand why you're failing? Instead of just marking streaks, it analyzes your journal entries and voice notes to identify patterns. Monday mornings are always rough, so it shouldn't schedule hard habits then. The AI coach would be like having a personal coach who reads your diary.",
    type: 'voice',
    duration: 87,
    tags: ['idea', 'startup', 'AI', 'habits'],
    summary: 'Concept for an AI-powered habit tracker that learns from behavioral patterns.',
    is_starred: false,
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'note-3',
    user_id: 'demo',
    project_id: 'proj-3',
    title: 'Weekly sync — June 3rd',
    content:
      'Team discussed the launch timeline. Marketing wants two more weeks for campaign prep. Engineering says backend is 90% ready. Design is finalizing the dark mode. Action items: Sarah to share design files by Friday. Tom to deploy staging environment. We agreed to push launch to June 17th. Next meeting scheduled for June 10th.',
    type: 'meeting',
    duration: 1847,
    tags: ['meeting', 'launch', 'team'],
    summary: 'Weekly sync covering launch timeline. Pushed to June 17th.',
    action_items: [
      'Sarah to share design files by Friday',
      'Tom to deploy staging environment',
      'Schedule next meeting for June 10th',
    ],
    key_decisions: ['Launch pushed to June 17th', 'Marketing needs 2 additional weeks'],
    participants: ['Sarah', 'Tom', 'Marketing team'],
    is_starred: true,
    created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    id: 'note-4',
    user_id: 'demo',
    project_id: 'proj-1',
    title: 'Competitor analysis notes',
    content:
      "Spent the morning doing a deep dive on Notion, Obsidian, and Roam. Notion wins on collaboration but loses on speed. Obsidian is powerful but too technical for mainstream users. Roam has a cult following but confusing UX. Our opportunity: combine Notion's simplicity with Obsidian's knowledge graph, but add voice-first interaction. Nobody owns the voice-first second brain space yet.",
    type: 'text',
    tags: ['research', 'competitors', 'strategy'],
    summary: 'Analysis of Notion, Obsidian, and Roam highlighting market opportunity for voice-first approach.',
    is_starred: false,
    created_at: new Date(Date.now() - 48 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 48 * 3600000).toISOString(),
  },
  {
    id: 'note-5',
    user_id: 'demo',
    project_id: 'proj-2',
    title: 'Book notes: Thinking Fast and Slow',
    content:
      "System 1 vs System 2 thinking. Most of our daily decisions are System 1 — fast, automatic, emotional. System 2 is slow, deliberate, analytical. The key insight: we overestimate how often we use System 2. Priming effects are powerful and scary. The halo effect explains so much of how we evaluate people unfairly. Anchoring bias affects every negotiation.",
    type: 'voice',
    duration: 203,
    tags: ['books', 'psychology', 'mental-models'],
    summary: 'Key insights from Kahneman covering cognitive biases and dual-process theory.',
    is_starred: false,
    created_at: new Date(Date.now() - 72 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 72 * 3600000).toISOString(),
  },
]

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),

      theme: 'dark',
      toggleTheme: () =>
        set((state) => {
          const newTheme = state.theme === 'dark' ? 'light' : 'dark'
          if (newTheme === 'dark') {
            document.documentElement.classList.add('dark')
          } else {
            document.documentElement.classList.remove('dark')
          }
          return { theme: newTheme }
        }),

      activeSection: 'dashboard',
      setActiveSection: (section) => set({ activeSection: section }),
      activeProjectId: null,
      setActiveProjectId: (id) => set({ activeProjectId: id }),
      activeNoteId: null,
      setActiveNoteId: (id) => set({ activeNoteId: id }),

      sidebarOpen: true,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      notes: DEMO_NOTES,
      setNotes: (notes) => set({ notes }),
      addNote: (note) =>
        set((state) => ({ notes: [note, ...state.notes] })),
      updateNote: (id, updates) =>
        set((state) => ({
          notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
        })),
      deleteNote: (id) =>
        set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),

      projects: DEMO_PROJECTS,
      setProjects: (projects) => set({ projects }),
      addProject: (project) =>
        set((state) => ({ projects: [project, ...state.projects] })),
      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),
      deleteProject: (id) =>
        set((state) => ({ projects: state.projects.filter((p) => p.id !== id) })),

      chatMessages: [],
      addChatMessage: (message) =>
        set((state) => ({ chatMessages: [...state.chatMessages, message] })),
      updateLastMessage: (content) =>
        set((state) => {
          const msgs = [...state.chatMessages]
          if (msgs.length > 0) msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content }
          return { chatMessages: msgs }
        }),
      clearChat: () => set({ chatMessages: [] }),

      recordingModalOpen: false,
      setRecordingModalOpen: (open) => set({ recordingModalOpen: open }),

      onboardingComplete: false,
      setOnboardingComplete: (complete) => set({ onboardingComplete: complete }),
    }),
    {
      name: 'driim-storage',
      partialize: (state) => ({
        theme: state.theme,
        onboardingComplete: state.onboardingComplete,
        // Don't persist notes/projects in localStorage when user is authed
        // (they come from Supabase). Persist only in demo mode (no user).
        notes: state.user ? [] : state.notes,
        projects: state.user ? [] : state.projects,
      }),
    }
  )
)
