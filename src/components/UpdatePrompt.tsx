import { useRegisterSW } from 'virtual:pwa-register/react'
import { t } from '../i18n'

const CHECK_INTERVAL = 60 * 60 * 1000

/** Offers new releases without interrupting a game. The draft is saved, so reloading is safe. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      setInterval(check, CHECK_INTERVAL)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })
  if (!needRefresh) return null
  return (
    <div role="status" className="border-b border-line bg-slab">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2">
        <p className="flex-1 text-sm">{t('A new version is ready. Your game is saved.')}</p>
        <button className="btn btn-quiet" onClick={() => setNeedRefresh(false)}>{t('Later')}</button>
        <button className="btn btn-primary" onClick={() => updateServiceWorker(true)}>{t('Update')}</button>
      </div>
    </div>
  )
}
