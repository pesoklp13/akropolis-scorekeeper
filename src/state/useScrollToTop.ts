import { useEffect } from 'react'

/** Scrolls to the top whenever `key` changes. */
export function useScrollToTop(key: unknown): void {
  useEffect(() => {
    // Keep the braces: newer browsers return a promise here, which React would call as a cleanup.
    window.scrollTo(0, 0)
  }, [key])
}
