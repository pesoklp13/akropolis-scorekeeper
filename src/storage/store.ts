import type { AppData } from '../domain/types'
import { emptyData, NewerSchemaError, parseData } from './schema'

/** Kept from the app's first name. Changing it would hide every game already saved. */
export const STORAGE_KEY = 'akropolis-scorekeeper'
export const RECOVERY_KEY = `${STORAGE_KEY}:recovery`

export type StorageStatus =
  | 'ok'
  /** localStorage is blocked; the app works in memory only. */
  | 'unavailable'
  /** The last write did not fit. */
  | 'quota'
  /** Some stored data was unreadable; the original was copied to RECOVERY_KEY. */
  | 'recovered'
  /** Written by a newer app version; never overwritten. */
  | 'newer'

/** Reading `window.localStorage` itself can throw when cookies are blocked. */
export function browserStorage(): Storage | null {
  try {
    const storage = window.localStorage
    const probe = `${STORAGE_KEY}:probe`
    try {
      storage.setItem(probe, '1')
      storage.removeItem(probe)
    } catch (error) {
      // A full disk quota still allows reading what is there.
      if (!isQuotaError(error) || storage.length === 0) throw error
    }
    return storage
  } catch {
    return null
  }
}

const isQuotaError = (error: unknown): boolean =>
  error instanceof DOMException &&
  (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')

export function parseStored(raw: string): { data: AppData; status: StorageStatus } {
  try {
    const { data, problems } = parseData(JSON.parse(raw))
    return { data, status: problems.length > 0 ? 'recovered' : 'ok' }
  } catch (error) {
    return { data: emptyData(), status: error instanceof NewerSchemaError ? 'newer' : 'recovered' }
  }
}

export function loadData(storage: Storage | null): { data: AppData; status: StorageStatus } {
  if (!storage) return { data: emptyData(), status: 'unavailable' }
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw === null) return { data: emptyData(), status: 'ok' }
    const loaded = parseStored(raw)
    if (loaded.status === 'recovered') {
      try {
        storage.setItem(RECOVERY_KEY, raw)
      } catch {
        // No room for a copy: leave the original alone rather than overwrite it.
        return { ...loaded, status: 'quota' }
      }
    }
    return loaded
  } catch {
    return { data: emptyData(), status: 'unavailable' }
  }
}

export function saveData(storage: Storage | null, data: AppData): 'ok' | 'quota' | 'unavailable' {
  if (!storage) return 'unavailable'
  try {
    const next = JSON.stringify(data)
    if (storage.getItem(STORAGE_KEY) !== next) storage.setItem(STORAGE_KEY, next)
    return 'ok'
  } catch (error) {
    return isQuotaError(error) ? 'quota' : 'unavailable'
  }
}

export function clearStorage(storage: Storage | null): void {
  try {
    storage?.removeItem(STORAGE_KEY)
    storage?.removeItem(RECOVERY_KEY)
  } catch {
    // Nothing is stored when storage is blocked.
  }
}
