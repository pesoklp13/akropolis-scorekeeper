import type { ReactNode } from 'react'
import { t } from '../i18n'

/** The chosen one is outlined. */
export const ring = (selected: boolean) => (selected ? 'outline-3 outline-offset-2 outline-ink' : '')

export function ColorField({
  colors,
  value,
  onChange,
}: {
  colors: readonly { name: string; value: string }[]
  value: string
  onChange: (color: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{t('Color')}</legend>
      <div className="grid grid-cols-6 gap-2">
        {colors.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={option.name}
            aria-pressed={option.value === value}
            className={`h-11 rounded-md ${ring(option.value === value)}`}
            style={{ backgroundColor: option.value }}
            onClick={() => onChange(option.value)}
          />
        ))}
      </div>
    </fieldset>
  )
}

/** Buttons that stay in sight at the bottom of a long form in a dialog. */
export const FormButtons = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] z-10 -mx-5 -mb-[max(1.25rem,env(safe-area-inset-bottom))] flex gap-2 border-t border-line bg-sheet px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] *:flex-1 *:px-2 sm:-bottom-5 sm:-mb-5 sm:pb-5">
    {children}
  </div>
)
