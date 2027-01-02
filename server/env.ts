/** The settings of the Worker. `GOOGLE_CLIENT_ID` and the like are looked up by the id of the provider. */
export interface Env {
  /** Where the app is, such as `https://scorecards.soleware.eu`. */
  APP_ORIGIN: string
  /** Any long random text. Changing it signs everyone out. */
  SESSION_SECRET?: string
  [setting: string]: unknown
}

export const setting = (env: Env, name: string): string | null => {
  const value = env[name]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}
