import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { springSoft } from '../../lib/motion'

function useOverlayBehaviour(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])
}

/** Overlays render into the phone-sized app layer so they stay inside the frame. */
function OverlayPortal({ children }: { children: ReactNode }) {
  const target = typeof document !== 'undefined' ? document.getElementById('app-layer') : null
  return createPortal(children, target ?? document.body)
}

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  eyebrow?: ReactNode
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  width?: string
}) {
  useOverlayBehaviour(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <OverlayPortal>
          <div className="pointer-events-auto absolute inset-0 z-[100] flex flex-col justify-end">
            <motion.div
              className="absolute inset-0 bg-ink/40 backdrop-blur-[3px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={springSoft}
              className="relative flex max-h-[90%] flex-col overflow-hidden rounded-t-[30px] border-t border-line bg-surface shadow-pop"
            >
              <div className="flex shrink-0 justify-center pb-1 pt-2.5">
                <span className="h-1.5 w-11 rounded-full bg-line-strong" />
              </div>
              <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-3.5 pt-1">
                <div className="min-w-0">
                  {eyebrow && <div className="mb-1.5 flex flex-wrap items-center gap-2">{eyebrow}</div>}
                  <h2 className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
                    {title}
                  </h2>
                  {description && (
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink"
                >
                  <X className="size-4.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
              {footer && (
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2/50 px-5 py-4">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </OverlayPortal>
      )}
    </AnimatePresence>
  )
}

export function Drawer({
  open,
  onClose,
  eyebrow,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  eyebrow?: ReactNode
  title: ReactNode
  children: ReactNode
  width?: string
}) {
  useOverlayBehaviour(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <OverlayPortal>
          <div className="pointer-events-auto absolute inset-0 z-[90] flex justify-end">
            <motion.div
              className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={typeof title === 'string' ? title : 'Details'}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={springSoft}
              className="relative flex h-full w-full flex-col bg-surface shadow-pop"
            >
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  {eyebrow && <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div>}
                  <div className="font-display text-[1.55rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
                    {title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink"
                >
                  <X className="size-4.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-5 pb-8">{children}</div>
            </motion.aside>
          </div>
        </OverlayPortal>
      )}
    </AnimatePresence>
  )
}
