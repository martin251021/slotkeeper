import { type RefObject, useEffect, useState } from 'react'

type ScrollEdges = {
  canScrollUp: boolean
  canScrollDown: boolean
}

/** Updates on scroll and on resize; both are false when nothing overflows. */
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
