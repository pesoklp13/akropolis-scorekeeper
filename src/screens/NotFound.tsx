import { t } from '../i18n'
export function NotFound({ title, back, label }: { title: string; back: string; label: string }) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>{title}</h1>
      <p className="text-ink-soft">{t('It may have been deleted, or saved in another browser.')}</p>
      <a href={`#${back}`} className="btn w-full">
        {label}
      </a>
    </div>
  )
}

/** Shown on a scoring page when nothing is being scored. */
export function NoGame() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>{t('No game in progress')}</h1>
      <a href="#/" className="btn btn-primary w-full">{t('New game')}</a>
    </div>
  )
}
