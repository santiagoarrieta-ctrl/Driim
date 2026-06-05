import {
  Key, Moon, Sun, Trash2, Download, ExternalLink, Brain, Mic, LogOut,
  CheckCircle2, XCircle, Database, User
} from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { isClaudeConfigured } from '@/lib/claude'
import { isWhisperConfigured } from '@/lib/whisper'
import { isSupabaseConfigured } from '@/lib/supabase'
import { signOut } from '@/lib/api/auth'
import toast from 'react-hot-toast'

function SettingRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-white/5 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white">{label}</p>
        {description && <p className="text-xs text-white/40 mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full transition-colors ${checked ? 'bg-brand-500' : 'bg-white/10'}`}
    >
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-1'}`} />
    </button>
  )
}

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`flex items-center gap-1.5 text-xs font-medium ${ok ? 'text-accent-green' : 'text-white/30'}`}>
      {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
      {label}
    </span>
  )
}

export function SettingsView() {
  const { theme, toggleTheme, notes, projects, user, setUser, setNotes, setProjects } = useAppStore()
  const [notifications, setNotifications] = useState(true)
  const [autoTag, setAutoTag] = useState(true)
  const [autoSummarize, setAutoSummarize] = useState(true)

  const handleSignOut = async () => {
    try {
      await signOut()
      setUser(null)
      setNotes([])
      setProjects([])
      toast.success('Signed out.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign out failed')
    }
  }

  const exportData = () => {
    const data = { notes, projects, exported_at: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `driim-export-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported!')
  }

  return (
    <div className="space-y-6 max-w-2xl animate-fade-in">
      {/* Account */}
      {user && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-brand-400" />
            <h3 className="font-semibold text-white">Account</h3>
          </div>
          <SettingRow label="Email" description={user.full_name ?? 'No name set'}>
            <span className="text-xs text-white/40 font-mono">{user.email}</span>
          </SettingRow>
          <SettingRow label="Sign out" description="You'll need to log back in">
            <button onClick={handleSignOut} className="flex items-center gap-2 text-sm text-white/50 hover:text-accent-red bg-surface-3 hover:bg-accent-red/10 px-3 py-1.5 rounded-xl transition-all">
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </SettingRow>
        </div>
      )}

      {/* Integration status */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-4 h-4 text-accent-blue" />
          <h3 className="font-semibold text-white">Integration Status</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { ok: isSupabaseConfigured(), label: 'Supabase', desc: 'Auth + DB + Storage' },
            { ok: isClaudeConfigured(), label: 'Claude API', desc: 'AI chat + enrichment' },
            { ok: isWhisperConfigured(), label: 'Whisper API', desc: 'Voice transcription' },
          ].map(({ ok, label, desc }) => (
            <div key={label} className={`rounded-xl p-3 border ${ok ? 'border-accent-green/20 bg-accent-green/5' : 'border-white/5 bg-surface-3'}`}>
              <StatusBadge ok={ok} label={label} />
              <p className="text-xs text-white/30 mt-1">{desc}</p>
            </div>
          ))}
        </div>
        {!isSupabaseConfigured() && (
          <p className="text-xs text-white/30 mt-3">
            Add keys to <code className="text-brand-400 bg-brand-500/10 px-1 py-0.5 rounded text-xs">.env</code> file — copy from{' '}
            <code className="text-brand-400 bg-brand-500/10 px-1 py-0.5 rounded text-xs">.env.example</code>
          </p>
        )}
      </div>

      {/* API Keys */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Key className="w-4 h-4 text-brand-400" />
          <h3 className="font-semibold text-white">API Keys</h3>
        </div>
        <div className="space-y-5">
          {[
            {
              label: 'Anthropic API Key',
              envKey: 'VITE_ANTHROPIC_API_KEY',
              placeholder: 'sk-ant-…',
              link: 'https://console.anthropic.com',
              linkLabel: 'console.anthropic.com',
              color: 'text-brand-400',
              configured: isClaudeConfigured(),
            },
            {
              label: 'OpenAI API Key',
              envKey: 'VITE_OPENAI_API_KEY',
              placeholder: 'sk-…',
              link: 'https://platform.openai.com',
              linkLabel: 'platform.openai.com',
              color: 'text-accent-green',
              configured: isWhisperConfigured(),
            },
            {
              label: 'Supabase URL',
              envKey: 'VITE_SUPABASE_URL',
              placeholder: 'https://xxx.supabase.co',
              link: 'https://supabase.com',
              linkLabel: 'supabase.com',
              color: 'text-accent-blue',
              configured: isSupabaseConfigured(),
            },
          ].map(({ label, envKey, placeholder, link, linkLabel, color, configured }) => (
            <div key={envKey}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-white/50 font-medium">{label}</label>
                <StatusBadge ok={configured} label={configured ? 'Configured' : 'Not set'} />
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 input-base text-xs font-mono text-white/40 bg-surface-3 cursor-default">
                  {envKey}=<span className="text-white/20">{placeholder}</span>
                </code>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-1 text-xs ${color} hover:opacity-80 whitespace-nowrap`}
                >
                  Get key <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-white/25 mt-1">
                Add to <code className="text-brand-400/60">.env</code> and restart the dev server
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Appearance */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Sun className="w-4 h-4 text-accent-yellow" />
          <h3 className="font-semibold text-white">Appearance</h3>
        </div>
        <SettingRow label="Theme" description="Switch between dark and light mode">
          <div className="flex items-center gap-0 bg-surface-3 rounded-xl p-1">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                onClick={() => theme !== t && toggleTheme()}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  theme === t ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'
                }`}
              >
                {t === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </SettingRow>
      </div>

      {/* AI */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-4 h-4 text-brand-400" />
          <h3 className="font-semibold text-white">AI Preferences</h3>
        </div>
        <SettingRow label="Auto-suggest tags" description="Claude generates tags for new notes">
          <Toggle checked={autoTag} onChange={setAutoTag} />
        </SettingRow>
        <SettingRow label="Auto-summarize" description="Generate summaries after transcription">
          <Toggle checked={autoSummarize} onChange={setAutoSummarize} />
        </SettingRow>
        <SettingRow label="Transcription" description="Auto-transcribe with Whisper after recording">
          <StatusBadge ok={isWhisperConfigured()} label={isWhisperConfigured() ? 'Enabled' : 'Add OpenAI key'} />
        </SettingRow>
      </div>

      {/* Data */}
      <div className="card">
        <h3 className="font-semibold text-white mb-4">Your Data</h3>
        <SettingRow label="Export all data" description={`${notes.length} notes · ${projects.length} projects`}>
          <button onClick={exportData} className="flex items-center gap-2 text-sm text-white/60 hover:text-white bg-surface-3 hover:bg-surface-4 px-3 py-1.5 rounded-xl transition-colors">
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </SettingRow>
        <SettingRow label="Delete all notes" description="Permanently remove all local notes">
          <button
            onClick={() => { useAppStore.getState().setNotes([]); toast.success('All notes deleted.') }}
            className="btn-danger text-sm flex items-center gap-2 py-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete all
          </button>
        </SettingRow>
      </div>

      {/* About */}
      <div className="card">
        <h3 className="font-semibold text-white mb-3">About Driim</h3>
        <div className="space-y-1 text-sm text-white/40">
          <p>Version 0.2.0 — Phase 2</p>
          <p className="text-xs">React · Tailwind · Supabase · Claude API (claude-sonnet-4-6) · Whisper API · pgvector RAG</p>
        </div>
      </div>
    </div>
  )
}
