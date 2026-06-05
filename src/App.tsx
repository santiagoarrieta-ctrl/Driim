import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { fetchNotes } from '@/lib/api/notes'
import { fetchProjects } from '@/lib/api/projects'
import { Sidebar } from '@/components/Layout/Sidebar'
import { Header } from '@/components/Layout/Header'
import { Dashboard } from '@/components/Dashboard/Dashboard'
import { NotesView } from '@/components/Notes/NotesView'
import { ProjectsView } from '@/components/Projects/ProjectsView'
import { MeetingsView } from '@/components/Meetings/MeetingsView'
import { AskClaude } from '@/components/AI/AskClaude'
import { SettingsView } from '@/components/Settings/SettingsView'
import { VoiceRecorder } from '@/components/VoiceRecorder/VoiceRecorder'
import { Onboarding } from '@/components/Onboarding/Onboarding'
import { AuthPage } from '@/components/Auth/AuthPage'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export default function App() {
  const {
    theme,
    activeSection,
    sidebarOpen,
    onboardingComplete,
    user,
    setUser,
    setNotes,
    setProjects,
  } = useAppStore()

  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured())

  // Apply theme class on mount and theme change
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  // Supabase auth listener
  useEffect(() => {
    if (!isSupabaseConfigured()) return

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: session.user.user_metadata?.full_name,
          avatar_url: session.user.user_metadata?.avatar_url,
          created_at: session.user.created_at,
        })
      }
      setAuthLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: session.user.user_metadata?.full_name,
          avatar_url: session.user.user_metadata?.avatar_url,
          created_at: session.user.created_at,
        })
      } else {
        setUser(null)
      }
      setAuthLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [setUser])

  // Load user data from Supabase when authed
  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return

    Promise.all([
      fetchNotes(user.id).then(setNotes).catch(console.error),
      fetchProjects(user.id).then(setProjects).catch(console.error),
    ])
  }, [user, setNotes, setProjects])

  // ── Loading spinner while checking session ──────────────────
  if (authLoading) {
    return (
      <div className="h-screen bg-surface-0 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
      </div>
    )
  }

  // ── Onboarding ───────────────────────────────────────────────
  if (!onboardingComplete) {
    return <Onboarding />
  }

  // ── Auth gate (only if Supabase is configured) ───────────────
  if (isSupabaseConfigured() && !user) {
    return <AuthPage />
  }

  // ── Main app ─────────────────────────────────────────────────
  return (
    <div className="h-screen flex overflow-hidden bg-surface-0">
      <Sidebar />

      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300',
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-16'
        )}
      >
        <Header />

        <main className="flex-1 overflow-hidden">
          {activeSection === 'notes' ? (
            <div className="flex h-full">
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <NotesView />
              </div>
              {/* Ask Claude sidebar — only on xl screens */}
              <div className="hidden xl:flex w-80 border-l border-white/5 flex-col">
                <AskClaude />
              </div>
            </div>
          ) : (
            <div className="h-full overflow-y-auto p-4 sm:p-6">
              {activeSection === 'dashboard' && <Dashboard />}
              {activeSection === 'projects' && <ProjectsView />}
              {activeSection === 'meetings' && <MeetingsView />}
              {activeSection === 'settings' && <SettingsView />}
            </div>
          )}
        </main>
      </div>

      <VoiceRecorder />
    </div>
  )
}
