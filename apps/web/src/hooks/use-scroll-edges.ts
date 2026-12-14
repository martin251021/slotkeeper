import { type RefObject, useEffect, useState } from 'react'

type ScrollEdges = {
  /** There is content above the visible part. */
  canScrollUp: boolean
  /** There is content below the visible part. */
  canScrollDown: boolean
}

/**
 * Whether an element scrolled vertically has hidden content above or below, e.g. to fade its
 * edges. Updates on scroll and when the element is resized; both are false when nothing
 * overflows.
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({ canScrollUp: false, canScrollDown: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const update = () => {
      // Rounded: on zoomed or high-density screens scrollTop can be fractional.
      const top = Math.ceil(el.scrollTop)
      setEdges({
        canScrollUp: top > 0,
        canScrollDown: top + el.clientHeight < el.scrollHeight,
      })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [ref])

  return edges
}
