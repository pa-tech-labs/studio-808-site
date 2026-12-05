// Scroll-reveal, site-wide. One IntersectionObserver per
// element, disconnected the first time it is seen, so every reveal runs once.
// Under prefers-reduced-motion, or without IntersectionObserver, elements are
// "in view" from the start.

import { useEffect, useRef, useState } from 'react'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const canObserve = () => typeof window !== 'undefined' && 'IntersectionObserver' in window

/** True once the element has scrolled into view, and from then on. */
export function useInView<T extends Element>(rootMargin = '0px 0px -10% 0px') {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(() => prefersReducedMotion() || !canObserve())
  useEffect(() => {
    if (inView || !ref.current) return
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        setInView(true)
        io.disconnect()
      }
    }, { rootMargin, threshold: 0.12 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [inView, rootMargin])
  return { ref, inView }
}
