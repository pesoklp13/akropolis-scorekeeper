import { createContext, use, type Dispatch } from 'react'
import type { AppData, Player, Team } from '../domain/types'
import type { StorageStatus } from '../storage/store'
import type { Action } from './reducer'

export interface ConfirmOptions {
  title: string
  body: string
  action: string
  danger?: boolean
  /** What the button that changes nothing says. */
  cancel?: string
}

export interface AppContextValue {
  data: AppData
  dispatch: Dispatch<Action>
  storageStatus: StorageStatus
  /** Also finds the teams of a game inside its `TeamScope`. */
  playerById: (id: string) => Player
  /** The teams of the game being shown. */
  teams?: Team[] | null
  /** Shows a short message at the bottom of the screen. */
  notify: (message: string) => void
  confirm: (options: ConfirmOptions) => Promise<boolean>
  /** Deletes everything this app stored in the browser. */
  reset: () => void
  /** Swaps in imported data, and allows writing again if it was blocked. */
  replaceData: (data: AppData) => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const value = use(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}
