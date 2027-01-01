import type { CategoryId } from './types'

/** Each text is a small city of three rows: + counts, - does not count, and . is another district. */
export const EXAMPLE_CITIES: Record<CategoryId, [string, string, string]> = {
  houses: ['++..', '++..-', '+...'],
  markets: ['+.--', '.....', '.+.+'],
  barracks: ['.+..', '..-.+', '+...'],
  temples: ['...-', '.+.+.', '-...'],
  gardens: ['+...', '..++.', '...+'],
}
