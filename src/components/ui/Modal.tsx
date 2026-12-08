import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { IconButton } from './Button'

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // Stop the page behind from scrolling under the dialog.
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  // Into the page's body, not where it was opened: a panel's frosted glass
  // (backdrop-filter) would otherwise hold the dialog and its shade inside the
  // panel, wherever the page happens to be scrolled.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1E1B16]/30 backdrop-blur-[3px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`relative flex max-h-[86vh] w-full ${width} flex-col overflow-hidden rounded-card bg-surface shadow-lift`}
          >
            <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-2">
              <div className="min-w-0">
                <h2 className="font-display text-[22px] font-light leading-tight tracking-[-0.015em]">
                  {title}
                </h2>
                {subtitle && <p className="mt-1 text-[13px] text-ink-3">{subtitle}</p>}
              </div>
              <IconButton name="x" label="Close" onClick={onClose} className="-mr-2 -mt-1 bg-sunken" />
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
            {footer && (
              <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 px-6 py-4">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
