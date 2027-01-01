import akropolis from '../assets/covers/akropolis.svg'
import bere from '../assets/covers/bere.svg'
import gaudi from '../assets/covers/gaudi.svg'
import hot from '../assets/covers/hot.svg'
import rivers from '../assets/covers/rivers.svg'
import { initialsOf, isOwnKind, type OwnKind } from '../domain/library'

/** Drawn for this app. They don't copy the artwork of the games. */
const COVERS: Record<OwnKind, string> = { akropolis, bere, hot, gaudi, rivers }
const OWN_COLORS: Record<OwnKind, string> = {
  akropolis: '#1f5fb4', bere: '#0a6b78', hot: '#b03a1c', gaudi: '#a82059', rivers: '#1a6e47',
}
/** White text reads well on all of these. */
const COLORS = ['#a82059', '#1f5fb4', '#1a6e47', '#935500', '#6b3f94', '#0a6b78', '#b03a1c', '#4a5a78']

/** Every title keeps its color. */
export const colorOf = (key: string): string =>
  isOwnKind(key) ? OWN_COLORS[key] : COLORS[Array.from(key).reduce((sum, c) => (sum * 31 + c.codePointAt(0)!) % 9973, 7) % COLORS.length]

/** The picture of a game, or its initials. Decorative: the title is always shown next to it. `className` sets the size. */
export function Cover({ game: { key, title }, className }: { game: { key: string; title: string }; className: string }) {
  if (isOwnKind(key)) return <img src={COVERS[key]} alt="" className={`block shrink-0 object-cover ${className}`} />
  return (
    <span
      aria-hidden="true"
      className={`@container flex shrink-0 items-center justify-center font-bold text-white ${className}`}
      style={{ backgroundColor: colorOf(key) }}
    >
      <span className="text-[38cqw] leading-none">{initialsOf(title)}</span>
    </span>
  )
}
