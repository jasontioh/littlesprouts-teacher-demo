import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, Info, Sparkles, X } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { springSoft } from '../lib/motion'
import { cn } from '../lib/utils'

type ToastTone = 'success' | 'info' | 'default'

interface ToastItem {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'bg-brand-soft text-brand-ink',
  info: 'bg-sky-soft text-ink',
  default: 'bg-sun-soft text-ink',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const counter = useRef(0)

  useEffect(() => {
    setLayer(document.getElementById('app-layer'))
  }, [])

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback<ToastContextValue['toast']>(
    ({ title, description, tone = 'success' }) => {
      const id = ++counter.current
      setToasts((list) => [...list.slice(-2), { id, title, description, tone }])
      window.setTimeout(() => dismiss(id), 3400)
    },
    [dismiss],
  )

  const toastUi = (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-3 bottom-24 z-[130] flex flex-col items-center gap-2"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'info' ? Info : Sparkles
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={springSoft}
              className="pointer-events-auto relative flex w-full items-start gap-2.5 rounded-2xl border border-line bg-surface p-3 pr-8 shadow-pop"
              role="status"
            >
              <span
                className={cn(
                  'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl',
                  TONE_STYLES[t.tone],
                )}
              >
                <Icon className="size-4" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-snug text-ink">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="absolute right-2.5 top-2.5 cursor-pointer rounded-lg p-1 text-ink-3 transition hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {layer ? createPortal(toastUi, layer) : null}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
