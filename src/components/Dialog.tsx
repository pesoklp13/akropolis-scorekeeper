import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Keeps the title clear of a button in the top right corner. */
  roomForAction?: boolean
}

export function Dialog({ title, onClose, children, roomForAction = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md bg-slab p-5 text-ink"
    >
      <h2 id={titleId} className={`mb-2 ${roomForAction ? 'pr-20' : ''}`}>
        {title}
      </h2>
      {children}
    </dialog>
  )
}
