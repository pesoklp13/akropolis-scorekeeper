import type { ReactNode } from 'react'

/** Short numbers side by side. */
export function Facts({ facts }: { facts: [label: string, value: string | number][] }) {
  return (
    <dl className="slab grid grid-cols-2 gap-x-6 px-4 py-2 sm:grid-cols-3">
      {facts.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-2 py-1">
          <dt className="text-ink-soft">{label}</dt>
          <dd className="num text-xl whitespace-nowrap">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export interface Highlight {
  label: string
  /** The answer, such as a name or a score. */
  value: ReactNode
  detail: string
  href?: string
}

/** Answers that need a few words, one per row. */
export function Highlights({ rows, label }: { rows: Highlight[]; label: string }) {
  return (
    <ul className="slab divide-y divide-line" aria-label={label}>
      {rows.map(({ label: name, value, detail, href }) => {
        const content = (
          <>
            <span className="block text-sm text-ink-soft">{name}</span>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="min-w-0 font-semibold break-words">{value}</span>
              <span className={href ? 'underline underline-offset-4' : 'text-ink-soft'}>{detail}</span>
            </span>
          </>
        )
        return (
          <li key={name}>
            {href ? (
              <a href={href} className="block px-4 py-2">
                {content}
              </a>
            ) : (
              <div className="px-4 py-2">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
