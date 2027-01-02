import type { ReactNode } from 'react'
import type { StepId } from '../domain/categories'

/** Original line icons, drawn on a 24 × 24 grid. */
const PATHS: Record<StepId | 'games' | 'search' | 'star' | 'back' | 'next' | 'down' | 'close' | 'check' | 'plus' | 'edit' | 'share' | 'history' | 'stats' | 'settings' | 'bere' | 'hot' | 'gaudi' | 'rivers' | 'points' | 'winner' | 'set', ReactNode> = {
  houses: <path d="M3 12 12 4l9 8M6 10v10h12V10M10 20v-5h4v5" />,
  // An amphora
  markets: <path d="M9 3h6M10 3v4c-3 2-4 4-4 7 0 3 2 5 4 7h4c2-2 4-4 4-7 0-3-1-5-4-7V3M10 6H6v5M14 6h4v5M6.5 13h11" />,
  // A round shield in front of a spear
  barracks: <path d="M12 6a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM17 8l4-5M21 3l-3.5 1M21 3v3.5" />,
  temples: <path d="M3 9 12 3l9 6ZM5.5 9v9M10 9v9M14 9v9M18.5 9v9M3 18h18M2 21h20" />,
  // An olive sprig
  gardens: <path d="M5 21C8 14 12 9 19 4M10 13c-4 0-5-2-5-5 3 0 5 2 5 5ZM14 8.5c-3-1-3.5-3-3-5.5 2.5 1 4 3 3 5.5ZM11 12.5c1 3 3.5 4 6.5 3-1-3-3.5-4.5-6.5-3ZM15 7.8c1.5 2 3.5 2.5 6 1.2-1.5-2-4-2.5-6-1.2Z" />,
  // Cut stone blocks
  stones: <path d="M3 13h9v7H3ZM12 13h9v7h-9ZM7.5 6h9v7h-9Z" />,
  players: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c0-4 3-7 7-7s7 3 7 7M16 3.5a4 4 0 0 1 0 7M18.5 14.5c2 1 3.5 3.5 3.5 6.5" />,
  // A laurel wreath
  results: <path d="M8 4C4 7 3 11 5 15c1 3 4 5 7 5s6-2 7-5c2-4 1-8-3-11M4 9l3 1M4 13l4 0M6 17l3-2M20 9l-3 1M20 13h-4M18 17l-3-2" />,
  // A bull's head
  bere: <path d="M8 8C4.5 8.5 2.5 6.5 3 3M16 8c3.5.5 5.5-1.5 5-5M8 8c2-1.3 6-1.3 8 0l-1 7.5c.8 1 .8 2.5 0 3.5-1.5 2-4.5 2-6 0-.8-1-.8-2.5 0-3.5ZM8 9.5 4.5 11l3.9 1.5M16 9.5l3.5 1.5-3.9 1.5M10.5 18h.01M13.5 18h.01" />,
  hot: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2 2 2C10 8.5 11 5.5 12 3Z" />,
  // The towers of a basilica
  gaudi: <path d="M4 21v-8l2-6 2 6v8M10 21V9l2-6 2 6v12M16 21v-8l2-6 2 6v8M2 21h20M6 16h.01M12 12h.01M12 16h.01M18 16h.01" />,
  // A pearl above two streams
  rivers: <path d="M12 2.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10.5 6.5A1.5 1.5 0 0 1 12 5M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20.5c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />,
  // Tally marks
  points: <path d="M6 5v14M10 5v14M14 5v14M18 5v14M3 16.5 21 7.5" />,
  // A trophy
  winner: <path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 14v5M8 20h8" />,
  // A podium
  set: <path d="M3 20v-7h6M9 20V8h6v12M15 11h6v9M2 20h20M12 3v2" />,
  games: <path d="M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z" />,
  search: <path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20.5 20.5" />,
  star: <path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4 6.4 20.4l1.1-6.3L3 9.7l6.2-.9Z" />,
  back: <path d="m14.5 5-7 7 7 7" />,
  next: <path d="m9.5 5 7 7-7 7" />,
  down: <path d="m5 9.5 7 7 7-7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 5 5L19.5 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M4 20v-4L16 4l4 4L8 20ZM13 7l4 4" />,
  share: <path d="M12 15V3.5M8 7l4-4 4 4M6 11H4.5v9.5h15V11H18" />,
  history: <path d="M7 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2h10v2a3 3 0 0 0 3 3M7 3v13M10.5 8h5M10.5 12h5" />,
  stats: <path d="M3 21h18M6 21V11M12 21V4M18 21v-7M4 11h4M10 4h4M16 14h4" />,
  settings: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
}

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'size-6', filled = false }: { name: IconName; className?: string; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}
