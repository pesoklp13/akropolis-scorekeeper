import type { CategoryId } from '../domain/types'
import { Icon } from './icons'

const HEXAGON = 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)'

/** A tile in the color of its district: a star for a plaza, the district's own symbol otherwise. */
export function DistrictToken({ id, plaza = false, className = 'size-7' }: { id: CategoryId; plaza?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`cat-${id} inline-flex shrink-0 items-center justify-center bg-(--cat) text-(--on-cat) ${className}`}
      style={{ clipPath: HEXAGON }}
    >
      {plaza ? (
        <svg viewBox="0 0 24 24" className="size-3/5" fill="currentColor">
          <path d="m12 2 3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6Z" />
        </svg>
      ) : (
        <Icon name={id} className="size-3/5" />
      )}
    </span>
  )
}
