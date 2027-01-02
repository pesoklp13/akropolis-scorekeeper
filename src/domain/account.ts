/** What the app and the sign-in server in `server/` tell each other. */
export interface Account {
  /** The provider and its own id of the person. Emails can change hands, so they never identify anyone. */
  id: string
  provider: string
  name: string | null
  email: string | null
}

export interface SessionInfo {
  /** The providers that are set up, in the order to offer them. */
  providers: { id: string; name: string }[]
  account: Account | null
}

/** Why signing in did not work. Part of the address that the server sends people back to. */
export type SignInProblem = 'cancelled' | 'expired' | 'failed'
