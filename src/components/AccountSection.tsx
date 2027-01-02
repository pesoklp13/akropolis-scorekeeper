import type { SignInProblem } from '../domain/account'
import { t, type Key } from '../i18n'
import { useApp } from '../state/context'
import { signInUrl, useAccount } from '../state/useAccount'

const PROBLEMS: Record<SignInProblem, Key> = {
  cancelled: 'Signing in was cancelled.',
  expired: 'Signing in took too long. Please try again.',
  failed: 'Signing in didn’t work. Please try again.',
}

export function AccountSection({ problem }: { problem?: string }) {
  const { info, signOut } = useAccount()
  const { notify } = useApp()
  if (!info) return null
  const { account, providers } = info
  const message = !account && problem && Object.hasOwn(PROBLEMS, problem) ? PROBLEMS[problem as SignInProblem] : null

  return (
    <section className="space-y-2">
      <h2>{t('Account')}</h2>
      {account ? (
        <div className="slab flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold break-words">{account.name ?? account.email ?? t('Signed in')}</p>
            {account.name && account.email && <p className="text-sm break-words text-ink-soft">{account.email}</p>}
          </div>
          <button
            className="link shrink-0"
            onClick={async () => notify((await signOut()) ? t('Signed out') : t('Signing out didn’t work. Check your connection.'))}
          >{t('Sign out')}</button>
        </div>
      ) : (
        providers.map(({ id, name }) => (
          <a key={id} className="btn w-full" href={signInUrl(id)}>{t('Sign in with {provider}', { provider: name })}</a>
        ))
      )}
      {message && <p role="alert" className="text-danger">{t(message)}</p>}
      <p className="text-sm text-ink-soft">{t('Signing in is optional. Your games stay on this device either way.')}</p>
    </section>
  )
}
