import { create } from 'zustand'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon } from './icons'

type Tone = 'good' | 'critical' | 'info'

interface Toast {
  id: number
  tone: Tone
  message: string
}

interface ToastState {
  toasts: Toast[]
  push: (message: string, tone?: Tone) => void
  dismiss: (id: number) => void
}

let nextId = 1

export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (message, tone = 'info') => {
    const id = nextId++
    set((s) => ({ toasts: [...s.toasts, { id, tone, message }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

/**
 * Confirmation lands in the same words as the action that caused it — "Approve
 * order" produces "Order approved", never "Success".
 */
export function ToastHost() {
  const toasts = useToasts((s) => s.toasts)
  const dismiss = useToasts((s) => s.dismiss)

  // A black pill, as the confirmation of the thing just done; honey marks it done.
  const tones: Record<Tone, { icon: 'check' | 'alert' | 'sparkle'; mark: string }> = {
    good: { icon: 'check', mark: 'bg-honey text-[#1E1B16]' },
    critical: { icon: 'alert', mark: 'bg-[#F29A82] text-[#1E1B16]' },
    info: { icon: 'sparkle', mark: 'bg-white/15 text-white' },
  }

  return (
    <div
      className="no-print pointer-events-none fixed bottom-8 left-1/2 z-[70] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const tone = tones[t.tone]
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full bg-[#1E1B16] py-2 pl-2 pr-4 text-white shadow-lift"
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${tone.mark}`}>
                <Icon name={tone.icon} className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              <p className="min-w-0 flex-1 text-[13.5px] leading-snug">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss"
                className="text-white/55 transition-colors hover:text-white"
              >
                <Icon name="x" className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
