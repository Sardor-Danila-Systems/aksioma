'use client'
/**
 * Right-side drawer on desktop, bottom sheet on phones ("right side drawer" / "layered drawer" from the shelf):
 * the page stays visible behind it, so the visitor never loses their place. Focus is trapped, Esc and the backdrop
 * close it, page scroll (Lenis included) stops while it is open. Stays mounted so it can slide in and out.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIsClient } from './hooks'
import { getLenis } from './SmoothScroll'
import { cx } from './ui'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])'

export function Sheet({ open, onClose, label, children, wide }: { open: boolean; onClose: () => void; label: string; children: ReactNode; wide?: boolean }) {
  const client = useIsClient()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    getLenis()?.stop()
    document.documentElement.style.overflow = 'hidden'
    const focus = setTimeout(() => {
      const el = panel.current
      const first = el?.querySelector<HTMLElement>('[autofocus]') ?? el?.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus({ preventScroll: true })
    }, 80)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      const el = panel.current
      if (e.key !== 'Tab' || !el) return
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null)
      if (!items.length) return
      const a = items[0]
      const z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(focus)
      document.removeEventListener('keydown', onKey)
      getLenis()?.start()
      document.documentElement.style.overflow = ''
      back?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  if (!client) return null
  return createPortal(
    <div className={cx('fixed inset-0 z-[80]', open ? 'visible' : 'pointer-events-none invisible [transition:visibility_0s_400ms]')} inert={!open} data-lenis-prevent>
      <div aria-hidden onClick={onClose} className={cx('absolute inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          'absolute flex flex-col overflow-hidden bg-chalk shadow-[var(--shadow-pop)] transition-transform duration-[400ms] ease-[var(--ease-out)]',
          'inset-x-0 bottom-0 max-h-[94dvh] rounded-t-[28px] md:inset-y-3 md:right-3 md:left-auto md:max-h-none md:rounded-[28px]',
          wide ? 'md:w-[620px]' : 'md:w-[540px]',
          open ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-y-0 md:translate-x-[calc(100%+24px)]',
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-rule-2 md:hidden" aria-hidden />
        {children}
      </div>
    </div>,
    document.body,
  )
}
