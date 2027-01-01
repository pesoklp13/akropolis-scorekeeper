import { Fragment, type ReactNode } from 'react'
import { t, type Key, type Params } from '.'

/** A sentence with a link in it, which the text marks as `<a>…</a>`. */
export function T({ text, params, link }: { text: Key; params?: Params; link: (children: string) => ReactNode }) {
  const [before, inside, after] = t(text, params).split(/<\/?a>/)
  return (
    <Fragment>
      {before}
      {link(inside)}
      {after}
    </Fragment>
  )
}
