import { useState } from 'react'
import { useApp } from '../state/context'
import { Dialog } from './Dialog'
import { t } from '../i18n'

export function ShareButton({ text }: { text: string }) {
  const { notify } = useApp()
  const [showText, setShowText] = useState(false)

  const share = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text })
        return
      } catch (error) {
        // Closing the share sheet is not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      notify(t('Results copied'))
    } catch {
      setShowText(true)
    }
  }

  return (
    <>
      <button className="btn" onClick={share}>{t('Share results')}</button>
      {showText && (
        <Dialog title={t('Copy these results')} onClose={() => setShowText(false)}>
          <textarea
            readOnly
            rows={10}
            className="field py-2"
            aria-label={t('Results')}
            value={text}
            onFocus={(event) => event.target.select()}
          />
          <button className="btn mt-3 w-full" onClick={() => setShowText(false)}>{t('Close')}</button>
        </Dialog>
      )}
    </>
  )
}
