import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/**
 * The home screens' grid of cards. The cards rise into place once, in
 * reading order, when the page opens: the page's one orchestrated moment.
 */
export function Bento({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={`grid gap-4 ${className}`}
      initial={reduce ? false : 'hidden'}
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } }}
    >
      {children}
    </motion.div>
  )
}

export function Cell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={`min-w-0 ${className}`}
      variants={{
        hidden: { opacity: 0, y: 18 },
        show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
      }}
    >
      {children}
    </motion.div>
  )
}
