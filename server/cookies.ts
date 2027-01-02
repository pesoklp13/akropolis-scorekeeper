import { EncryptJWT, jwtDecrypt, type JWTPayload } from 'jose'

/** The `__Host-` prefix makes browsers refuse a cookie that is not secure or that a sibling domain set. */
export const SESSION = '__Host-session'
/** Links the answer of the provider to the browser that started signing in. */
export const FLOW = '__Host-signin'

const ATTRIBUTES = 'Path=/; Secure; HttpOnly; SameSite=Lax'

const keyOf = async (secret: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)))

/** Encrypts the content, so that only this server can read or change it. Each cookie only works under its own name. */
export async function sealCookie(name: string, content: JWTPayload, seconds: number, secret: string): Promise<string> {
  const value = await new EncryptJWT(content)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setAudience(name)
    .setIssuedAt()
    .setExpirationTime(`${seconds}s`)
    .encrypt(await keyOf(secret))
  return `${name}=${value}; Max-Age=${seconds}; ${ATTRIBUTES}`
}

export const clearCookie = (name: string): string => `${name}=; Max-Age=0; ${ATTRIBUTES}`

/** The content of a cookie, or null when it is missing, expired or not ours. */
export async function openCookie(request: Request, name: string, secret: string): Promise<JWTPayload | null> {
  const cookies = (request.headers.get('cookie') ?? '').split(/;\s*/)
  const value = cookies.find((cookie) => cookie.startsWith(`${name}=`))?.slice(name.length + 1)
  if (!value) return null
  try {
    const { payload } = await jwtDecrypt(value, await keyOf(secret), {
      audience: name,
      keyManagementAlgorithms: ['dir'],
      contentEncryptionAlgorithms: ['A256GCM'],
    })
    return payload
  } catch {
    return null
  }
}
