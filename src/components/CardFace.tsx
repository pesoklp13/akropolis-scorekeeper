import type { ReactNode } from 'react'
import type { Player } from '../domain/types'
import { Honeycomb } from './Honeycomb'

/** The top of a card: the picture, the name, and a line below it. */
export function CardFace({
  name,
  about,
  people,
  star,
  children,
}: {
  name: string
  about?: string
  people: readonly Pick<Player, 'name' | 'color' | 'symbol'>[]
  star?: boolean
  children?: ReactNode
}) {
  return (
    <>
      <Honeycomb people={people} star={star} letters on className="size-20 rounded-xl" />
      <span className="min-w-0 flex-1">
        <span className="block text-xl leading-tight font-bold">{name}</span>{' '}
        {about && <span className="mt-1 block text-sm">{about}</span>}
      </span>
      {children}
    </>
  )
}
