import { Brain, Mic, FolderOpen, Video, MessageSquare, ArrowRight, ChevronRight, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    icon: Brain,
    color: 'text-brand-400 bg-brand-500/15',
    title: 'Your AI-Powered Second Brain',
    description:
      'Driim captures everything you think, say, and hear — then lets Claude connect the dots. The more you capture, the smarter your second brain becomes.',
    cta: 'Get started',
  },
  {
    icon: Mic,
    color: 'text-accent-green bg-accent-green/15',
    title: 'Speak Your Mind',
    description:
      'Hit record and talk freely. Whisper AI will transcribe your words instantly, and Claude will suggest titles, tags, and summaries — so you can focus on thinking, not typing.',
    cta: 'Next',
  },
  {
    icon: FolderOpen,
    color: 'text-accent-blue bg-accent-blue/15',
    title: 'Organize Into Projects',
    description:
      'Group notes into Projects like "Work", "Personal Ideas", or "Book Notes". Each project builds its own knowledge base that Claude can search for you.',
    cta: 'Next',
  },
  {
    icon: Video,
    color: 'text-accent-yellow bg-accent-yellow/15',
    title: 'Transcribe Meetings',
    description:
      'Upload recordings from Zoom, Teams, or Google Meet. Claude will extract action items, key decisions, and participants automatically.',
    cta: 'Next',
  },
  {
    icon: MessageSquare,
    color: 'text-accent-purple bg-accent-purple/15',
    title: 'Ask Claude Anything',
    description:
      'Claude has full context of all your notes. Ask "What did I decide about the Q4 launch?" or "Summarize my product ideas" — and get instant, personalized answers.',
    cta: "Let's go →",
  },
]

export function Onboarding() {
  const { setOnboardingComplete } = useAppStore()
  const [step, setStep] = useState(0)
  const current = STEPS[step]
  const Icon = current.icon
  const isLast = step === STEPS.length - 1

  const advance = () => {
    if (isLast) {
      setOnboardingComplete(true)
    } else {
      setStep((s) => s + 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-0 px-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-brand-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-accent-purple/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <div className="w-10 h-10 rounded-2xl bg-brand-500 flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold text-white tracking-tight">Driim</span>
        </div>

        {/* Card */}
        <div className="bg-surface-2 rounded-3xl border border-white/8 p-8 text-center animate-slide-up">
          {/* Icon */}
          <div
            className={cn('w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6', current.color)}
          >
            <Icon className="w-8 h-8" />
          </div>

          {/* Content */}
          <h2 className="text-xl font-bold text-white mb-3 text-balance">{current.title}</h2>
          <p className="text-white/50 text-sm leading-relaxed text-balance">{current.description}</p>

          {/* CTA */}
          <button
            onClick={advance}
            className="mt-8 btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
          >
            {current.cta}
            {!isLast && <ArrowRight className="w-4 h-4" />}
            {isLast && <Sparkles className="w-4 h-4" />}
          </button>

          {/* Skip */}
          {!isLast && (
            <button
              onClick={() => setOnboardingComplete(true)}
              className="mt-3 text-sm text-white/30 hover:text-white/50 transition-colors"
            >
              Skip intro
            </button>
          )}
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={cn(
                'rounded-full transition-all',
                i === step ? 'w-6 h-2 bg-brand-400' : 'w-2 h-2 bg-white/15 hover:bg-white/25'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
