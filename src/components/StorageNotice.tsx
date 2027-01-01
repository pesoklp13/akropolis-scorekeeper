import { useState } from 'react'
import { useApp } from '../state/context'
import type { StorageStatus } from '../storage/store'
import { lazy, t } from '../i18n'

const MESSAGES: Record<Exclude<StorageStatus, 'ok'>, string> = lazy({
  unavailable:
    'This browser is blocking storage, so players and scores will be lost when you close the page. Leave private browsing or allow site data, or save a backup from Settings.',
  quota:
    'Browser storage is full, so your latest changes are not saved. Save a backup from Settings, then delete some games or free up space.',
  recovered:
    'Some saved data was damaged and could not be loaded. The rest is intact, and Settings has a copy of the original data to download.',
  newer:
    'Your saved data comes from a newer version of this app. It is untouched, but changes made here are not saved. Reload to update the app.',
})

export function StorageNotice() {
  const { storageStatus } = useApp()
  const [dismissed, setDismissed] = useState<StorageStatus>('ok')
  if (storageStatus === 'ok' || storageStatus === dismissed) return null
  return (
    <div role="alert" className="border-b border-line bg-slab">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
        <p className="flex-1 text-sm">{MESSAGES[storageStatus]}</p>
        <button className="btn" onClick={() => setDismissed(storageStatus)}>{t('Dismiss')}</button>
      </div>
    </div>
  )
}
