'use client'
/**
 * Floating pill navigation from the reference, which tightens as the page scrolls ("minimal top morph").
 * On phones the menu drops down over the page ("page drop") with large links.
 */
import { useEffect, useState } from 'react'
import { CENTRE } from '@core/centre'
import { telHref } from '@core/domain'
import { scrollToId } from '@/components/SmoothScroll'
import { Logo, Pill, cx } from '@/components/ui'
import { useSite } from './state'

const LINKS = ['directions', 'prices', 'groups', 'teachers', 'contacts'] as const

export function Header() {
  const { lang, t, book } = useSite()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    document.documentElement.style.overflow = menu ? 'hidden' : ''
  }, [menu])

  const go = (id: string) => {
    setMenu(false)
    setTimeout(() => scrollToId(id), menu ? 260 : 0)
  }

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 md:pt-4">
        <div
          className={cx(
            'pointer-events-auto flex w-full items-center gap-5 rounded-full border border-rule bg-white/95 pr-2 pl-5 backdrop-blur-md transition-[max-width,height,box-shadow] duration-500 ease-[var(--ease-out)] md:pl-7',
            scrolled || menu ? 'h-14 max-w-[1080px] shadow-[var(--shadow-lift)]' : 'h-[60px] max-w-[1296px]',
          )}
        >
          <a href={lang === 'ru' ? '/' : '/uz'} className="shrink-0 text-[19px]" aria-label="AKSIOMA">
            <Logo />
          </a>
          <nav className="hidden flex-1 items-center justify-center gap-0.5 lg:flex" aria-label={t.nav.menu}>
            {LINKS.map((k) => (
              <button key={k} onClick={() => go(k)} className="rounded-full px-3.5 py-2 text-[15px] font-medium text-ink/75 transition-colors hover:bg-chalk hover:text-ink">
                {t.nav[k]}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <a href={t.nav.otherHref} hrefLang={lang === 'ru' ? 'uz' : 'ru'} className="hidden h-10 items-center rounded-full px-3 text-[14px] font-semibold text-ink/70 transition-colors hover:bg-chalk hover:text-ink sm:inline-flex">
              {lang === 'ru' ? 'UZ' : 'RU'}
            </a>
            <a href={telHref(CENTRE.phone)} className="hidden h-10 items-center rounded-full px-3 font-mono text-[14px] text-ink/80 tabular transition-colors hover:bg-chalk hover:text-ink xl:inline-flex">
              {CENTRE.phone}
            </a>
            <span className="hidden sm:block">
              <Pill size="sm" onClick={() => book()}>
                {t.nav.book}
              </Pill>
            </span>
            <button
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              aria-controls="site-menu"
              className="grid size-10 place-items-center rounded-full bg-ink text-white lg:hidden"
              aria-label={menu ? t.nav.close : t.nav.menu}
            >
              <span className="relative block h-3 w-4" aria-hidden>
                <span className={cx('absolute left-0 h-[2px] w-4 rounded bg-current transition-transform duration-300', menu ? 'top-[5px] rotate-45' : 'top-0')} />
                <span className={cx('absolute left-0 h-[2px] w-4 rounded bg-current transition-transform duration-300', menu ? 'top-[5px] -rotate-45' : 'top-[10px]')} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        className={cx(
          'notebook fixed inset-0 z-40 flex flex-col bg-chalk px-6 pt-24 pb-8 transition-[transform,visibility] duration-[520ms] ease-[var(--ease-out)] lg:hidden',
          menu ? 'visible translate-y-0' : 'invisible -translate-y-full',
        )}
        aria-hidden={!menu}
      >
        <nav className="flex flex-col gap-1">
          {LINKS.map((k, i) => (
            <button
              key={k}
              tabIndex={menu ? 0 : -1}
              onClick={() => go(k)}
              style={{ transitionDelay: menu ? `${120 + i * 45}ms` : '0ms' }}
              className={cx('display py-2 text-left text-[clamp(28px,8vw,40px)] transition-[transform,opacity] duration-500 ease-[var(--ease-out)]', menu ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0')}
            >
              {t.nav[k]}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <Pill size="lg" full tabIndex={menu ? 0 : -1} onClick={() => (setMenu(false), book())}>
            {t.hero.primary}
          </Pill>
          <div className="flex items-center justify-between pt-2">
            <a href={telHref(CENTRE.phone)} tabIndex={menu ? 0 : -1} className="font-mono text-[16px] tabular">
              {CENTRE.phone}
            </a>
            <a href={t.nav.otherHref} tabIndex={menu ? 0 : -1} className="rounded-full bg-white px-4 py-2 text-[14px] font-semibold ring-1 ring-rule-2">
              {t.nav.otherLang}
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
