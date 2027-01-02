import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { Dialog } from '../components/Dialog'
import type { AppData, Player } from '../domain/types'
import { emptyData } from '../storage/schema'
import {
  browserStorage,
  clearStorage,
  loadData,
  parseStored,
  saveData,
  STORAGE_KEY,
  type StorageStatus,
} from '../storage/store'
import { AppContext, type ConfirmOptions } from './context'
import { reducer } from './reducer'
import { deviceLanguage, setLanguage, t } from '../i18n'

const storage = browserStorage()
const initial = loadData(storage)
/** Stored data we could not safely read or copy must not be overwritten by autosave. */
const isLocked = (status: StorageStatus) => status === 'newer' || status === 'quota'

const unknownPlayer = (id: string): Player => ({
  id,
  name: t('Unknown player'),
  color: '#55606a',
  symbol: null,
  favorite: false,
  archived: true,
  createdAt: '',
  updatedAt: '',
})

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, initial.data)
  const [storageStatus, setStorageStatus] = useState(initial.status)
  const locked = useRef(isLocked(initial.status))
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [question, setQuestion] = useState<
    (ConfirmOptions & { answer: (yes: boolean) => void }) | null
  >(null)

  useEffect(() => {
    if (locked.current) return
    const result = saveData(storage, data)
    setStorageStatus((previous) =>
      result === 'ok' && previous === 'recovered' ? 'recovered' : result,
    )
  }, [data])

  // Pick up changes made in another tab, so the two don't overwrite each other.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (locked.current || event.key !== STORAGE_KEY) return
      if (event.newValue === null) {
        dispatch({ type: 'replaceData', data: emptyData() })
        return
      }
      const incoming = parseStored(event.newValue)
      if (incoming.status === 'ok') dispatch({ type: 'replaceData', data: incoming.data })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const { theme } = data.preferences
  const spoken = data.preferences.language ?? deviceLanguage()
  // Before the screens below are rendered, because they read their texts from it.
  setLanguage(spoken)
  useEffect(() => {
    document.documentElement.lang = spoken
  }, [spoken])
  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    // The status bar of the phone takes the color of the page.
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    const color = () =>
      document
        .querySelector('meta[name=theme-color]')
        ?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--marble'))
    color()
    dark.addEventListener('change', color)
    return () => dark.removeEventListener('change', color)
  }, [theme])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), [])
  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setQuestion({ ...options, answer: resolve })),
    [],
  )
  const replaceData = useCallback((next: AppData) => {
    locked.current = false
    dispatch({ type: 'replaceData', data: next })
  }, [])
  const reset = useCallback(() => {
    clearStorage(storage)
    setStorageStatus(storage ? 'ok' : 'unavailable')
    replaceData(emptyData())
  }, [replaceData])

  const value = useMemo(() => {
    const players = new Map(data.players.map((p) => [p.id, p]))
    return {
      data,
      dispatch,
      storageStatus,
      playerById: (id: string) => players.get(id) ?? unknownPlayer(id),
      notify,
      confirm,
      reset,
      replaceData,
    }
  }, [data, storageStatus, notify, confirm, reset, replaceData])

  const answer = (yes: boolean) => {
    question?.answer(yes)
    setQuestion(null)
  }

  return (
    <AppContext value={value}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 text-center">
        {toast && (
          <p
            key={toast.id}
            className="inline-block rounded-md bg-action px-4 py-3 font-semibold text-on-action"
          >
            {toast.message}
          </p>
        )}
      </div>
      {question && (
        <Dialog title={question.title} onClose={() => answer(false)}>
          <p>{question.body}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <button
              className={`btn ${question.danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => answer(true)}
            >
              {question.action}
            </button>
            <button className="btn" onClick={() => answer(false)}>
              {question.cancel ?? t('Cancel')}
            </button>
          </div>
        </Dialog>
      )}
    </AppContext>
  )
}
