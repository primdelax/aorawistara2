import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

type RevealDirection = 'up' | 'left' | 'right' | 'tilt'

export function ScrollReveal({
  children,
  className,
  direction = 'up',
  delay = 0,
  tilt = 0,
}: {
  children: ReactNode
  className?: string
  direction?: RevealDirection
  delay?: number
  tilt?: number
}) {
  const reduceMotion = useReducedMotion()
  const initialX = direction === 'left' ? -28 : direction === 'right' ? 28 : 0
  const initialY = direction === 'up' || direction === 'tilt' ? 24 : 0

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: initialX, y: initialY, scale: direction === 'tilt' ? 0.97 : 1, rotate: tilt }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function AmbientGlow({
  className,
  duration = 18,
  delay = 0,
  driftX = 34,
  driftY = 20,
}: {
  className: string
  duration?: number
  delay?: number
  driftX?: number
  driftY?: number
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      aria-hidden="true"
      className={className}
      animate={reduceMotion ? undefined : { x: [0, driftX, 0], y: [0, driftY, 0], scale: [1, 1.08, 1] }}
      transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}
