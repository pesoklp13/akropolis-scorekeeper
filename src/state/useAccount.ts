import { useCallback, useEffect, useState } from 'react'
import type { SessionInfo } from '../domain/account'

const API = '/api/auth'

export const signInUrl = (provider: string): string => `${API}/login/${provider}`

/** Null where signing in is not available: offline, or on a copy of the app without the sign-in server. */
export async function loadSession(): Promise<SessionInfo | null> {
  try {
    const response = await fetch(`${API}/session`)
    // A host without the server may answer with a web page instead.
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null
    const info = (await response.json()) as SessionInfo
    return info.account || info.providers.length > 0 ? info : null
  } catch {
    return null
  }
}

/** Asks the server only when a screen uses it, so that the rest of the app stays offline. */
export function useAccount() {
  const [info, setInfo] = useState<SessionInfo | null>(null)
  useEffect(() => {
    let current = true
    void loadSession().then((loaded) => current && setInfo(loaded))
    return () => {
      current = false
    }
  }, [])

  const signOut = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch(`${API}/logout`, { method: 'POST' })
      if (!response.ok) return false
      setInfo(await loadSession())
      return true
    } catch {
      return false
    }
  }, [])
  return { info, signOut }
}
