import type { ReactNode } from 'react'
import { Icon } from './icons'

/** A titled group of rows that lead somewhere or do something. */
export function RowGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2">{title}</h2>
      <div className="slab divide-y divide-line overflow-hidden">{children}</div>
    </section>
  )
}

export function Row({
  label,
  hint,
  href,
  onClick,
  danger = false,
}: {
  label: string
  hint?: string
  href?: string
  onClick?: () => void
  danger?: boolean
}) {
  const className = `flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left ${danger ? 'text-danger' : ''}`
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
      </span>
      <Icon name="next" className="size-5 text-ink-soft" />
    </>
  )
  return href ? (
    <a href={href} className={className} {...(href.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })}>
      {content}
    </a>
  ) : (
    <button type="button" className={className} onClick={onClick}>
      {content}
    </button>
  )
}
