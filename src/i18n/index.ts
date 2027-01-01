import type { Language } from '../domain/types'
import { NOUNS, type Noun } from './nouns'
import { SK } from './sk'

/**
 * The English text itself is the key. Everything the app says has to be in `SK`, or it doesn't compile.
 * One English text with two Slovak ones gets a note after a `|`, which is not shown: `Update|score`.
 */
export type Key = keyof typeof SK
export type Params = Record<string, string | number | null>

export const LANGUAGES: readonly (readonly [Language, string])[] = [
  ['en', 'English'],
  ['sk', 'Slovenčina'],
]

/** The first language of the device that the app speaks. */
export const deviceLanguage = (languages: readonly string[] = navigator.languages ?? []): Language =>
  languages.map((tag) => tag.slice(0, 2).toLowerCase()).find((tag) => tag === 'en' || tag === 'sk') ?? 'en'

let current: Language = 'en'

/** `AppProvider` calls this before anything is shown, and again when the preference changes. */
export const setLanguage = (language: Language): void => {
  current = language
}
export const language = (): Language => current

/** A count with its noun, such as "3 games". */
export const plural = (n: number, noun: Noun): string => {
  const forms = NOUNS[current][noun]
  // English has two forms. Slovak has three: 1 hra, 2 to 4 hry, 5 hier.
  const form = n === 1 ? 0 : current === 'sk' && (n < 2 || n > 4) ? 2 : 1
  return `${n} ${forms[form]}`
}

/** Fills in `{name}`, and `{n:game}` as a count with its noun. */
export const fill = (text: string, params: Params = {}): string =>
  text.replace(/\{(\w+)(?::([\p{L} ]+))?\}/gu, (_, name: string, noun?: string) =>
    noun ? plural(Number(params[name]), noun as Noun) : String(params[name]),
  )

/** The text in the current language. */
export const t = (key: Key, params?: Params): string => fill(current === 'sk' ? SK[key] : key.replace(/\|.*$/, ''), params)

type Texts = { readonly [name: string]: Key | Texts } | readonly Key[]
type Translated<T> = { readonly [K in keyof T]: T[K] extends string ? string : Translated<T[K]> }

/** Texts kept outside of components. Each one is translated when it is read, so it follows the language. */
export function lazy<const T extends Texts>(texts: T): Translated<T> {
  const result = Array.isArray(texts) ? [] : {}
  for (const [name, text] of Object.entries(texts) as [string, Key | Texts][]) {
    const nested = typeof text === 'string' ? null : lazy(text)
    Object.defineProperty(result, name, { enumerable: true, get: () => nested ?? t(text as Key) })
  }
  return result as Translated<T>
}

type Option<O> = O extends readonly [infer V, ...infer T] ? readonly [V, ...{ [I in keyof T]: string }] : never

/** Options of a choice: a value, and texts that are translated when they are read. */
export const choices = <const O extends readonly [string, Key, ...Key[]]>(list: readonly O[]): readonly Option<O>[] =>
  list.map(([value, ...texts]) => {
    const option: string[] = [value]
    texts.forEach((text, index) => Object.defineProperty(option, index + 1, { enumerable: true, get: () => t(text) }))
    return option as unknown as Option<O>
  })
