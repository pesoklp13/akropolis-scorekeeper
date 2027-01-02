import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './icons'
import { t } from '../i18n'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Keeps the title clear of a button in the top right corner. */
  roomForAction?: boolean
  /** Nothing is lost by closing it: adds a cross, and a tap next to the dialog closes it too.
   * With `button`, only the cross closes it, so that a stray tap does not lose what was entered. */
  dismissible?: boolean | 'button'
}

export function Dialog({ title, onClose, children, roomForAction = false, dismissible = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // Before the dialog leaves the page, so that the focus goes back to what opened it.
  useLayoutEffect(() => {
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
      onClick={(event) => {
        // The padding belongs to the dialog as well, so compare positions.
        if (dismissible !== true || event.target !== ref.current) return
        const { top, right, bottom, left } = ref.current.getBoundingClientRect()
        if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) onClose()
      }}
      className="sheet mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:m-auto sm:w-[28rem] sm:rounded-3xl sm:pb-5"
    >
      <h2 id={titleId} className={`mb-2 text-xl font-bold ${roomForAction ? 'pr-20' : dismissible ? 'pr-10' : ''}`}>
        {title}
      </h2>
      {dismissible && (
        <button aria-label={t('Close')} className="absolute top-3 right-3 grid size-11 place-items-center" onClick={onClose}>
          <Icon name="close" />
        </button>
      )}
      {children}
    </dialog>
  )
}
