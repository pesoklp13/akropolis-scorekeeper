export function NotFound({ title, back, label }: { title: string; back: string; label: string }) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>{title}</h1>
      <p className="text-ink-soft">It may have been deleted, or saved in another browser.</p>
      <a href={`#${back}`} className="btn w-full">
        {label}
      </a>
    </div>
  )
}

/** Shown on a scoring page when nothing is being scored. */
export function NoGame() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>No game in progress</h1>
      <a href="#/new" className="btn btn-primary w-full">
        New game
      </a>
    </div>
  )
}
