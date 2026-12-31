import { useSyncExternalStore } from 'react'

/** Hash routes need no server rewrites, so deep links and reloads work on GitHub Pages. */
const read = () => window.location.hash.replace(/^#/, '') || '/'

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export const usePath = (): string => useSyncExternalStore(subscribe, read)

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  if (options.replace) window.location.replace(`#${path}`)
  else window.location.hash = path
}
