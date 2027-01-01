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
      className="sheet mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:m-auto sm:w-[28rem] sm:rounded-3xl sm:pb-5"
    >
      <h2 id={titleId} className={`mb-2 text-xl font-bold ${roomForAction ? 'pr-20' : ''}`}>
        {title}
      </h2>
      {children}
    </dialog>
  )
}
