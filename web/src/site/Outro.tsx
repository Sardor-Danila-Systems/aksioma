'use client'
/** The end of the page: the parents' app (the one dark chapter), questions, how to find the centre, the closing call, footer. */
import { CENTRE } from '@core/centre'
import { telHref } from '@core/domain'
import { Logo, Pill, cx } from '@/components/ui'
import { scrollToId } from '@/components/SmoothScroll'
import { routeHref } from './BookingSheet'
import { Wrap } from './Sections'
import { useSite } from './state'

export function AppChapter() {
  const { t } = useSite()
  const ta = t.app
  return (
    <section className="on-dark overflow-hidden bg-ink py-20 text-white md:py-28">
      <Wrap className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="display-2 max-w-[16ch] text-[32px] md:text-[44px]">{ta.title}</h2>
          <p className="mt-5 max-w-[44ch] text-[17px] leading-relaxed text-white/70">{ta.text}</p>
          <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {ta.points.map((p) => (
              <div key={p.title} className="border-t border-white/15 pt-4">
                <dt className="text-[17px] font-semibold">{p.title}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-white/65">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative mx-auto flex w-full max-w-[520px] justify-center gap-5 sm:gap-7">
          <div className="w-[46%] translate-y-8 rounded-[38px] bg-white/10 p-[7px] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
            <img src="/app/home.jpg" alt={ta.alt} className="w-full rounded-[31px]" loading="lazy" />
          </div>
          <div className="w-[46%] -translate-y-4 rounded-[38px] bg-white/10 p-[7px] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
            <img src="/app/progress.jpg" alt={ta.alt} className="w-full rounded-[31px]" loading="lazy" />
          </div>
        </div>
      </Wrap>
    </section>
  )
}

export function Faq() {
  const { t } = useSite()
  return (
    <section className="bg-white py-20 md:py-28">
      <Wrap className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <h2 className="display-2 text-[32px] md:text-[44px]">{t.faq.title}</h2>
        <div className="border-b border-rule">
          {t.faq.items.map((f) => (
            <details key={f.q} className="group border-t border-rule">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-medium md:text-[18px] [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="relative grid size-8 shrink-0 place-items-center rounded-full ring-1 ring-rule-2 transition-colors group-open:bg-ink group-open:ring-ink">
                  <span className="absolute h-[2px] w-3 rounded bg-ink transition-colors group-open:bg-white" />
                  <span className="absolute h-3 w-[2px] rounded bg-ink transition-transform duration-300 group-open:scale-y-0" />
                </span>
              </summary>
              <p className="max-w-[60ch] pb-6 text-[16px] leading-relaxed text-body">{f.a}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </section>
  )
}

export function Contacts() {
  const { lang, t } = useSite()
  const tc = t.contacts
  const q = encodeURIComponent(`${CENTRE.city[lang]}, ${CENTRE.address[lang]}`)
  const routes = [
    { name: 'Google Maps', href: `https://www.google.com/maps/search/?api=1&query=${q}` },
    { name: lang === 'ru' ? 'Яндекс Карты' : 'Yandex Xaritalar', href: routeHref(lang) },
    { name: '2GIS', href: `https://2gis.uz/samarkand/search/${q}` },
  ]
  return (
    <section id="contacts" className="scroll-mt-20 bg-chalk py-20 md:py-28">
      <Wrap className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
        <div>
          <h2 className="display-2 text-[32px] md:text-[44px]">{tc.title}</h2>
          <p className="mt-8 text-[22px] leading-snug font-medium md:text-[24px]">
            {CENTRE.city[lang]}, {CENTRE.address[lang]}
          </p>
          <p className="mt-1 text-[17px]">{CENTRE.building[lang]}</p>
          <p className="mt-3 text-[15px] text-muted">{CENTRE.landmark[lang]}</p>
          <dl className="mt-8 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-[13px] font-medium text-muted">{tc.hoursLabel}</dt>
              <dd className="mt-1 text-[16px]">{tc.hours}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">{tc.phoneLabel}</dt>
              <dd className="mt-1">
                <a href={telHref(CENTRE.phone)} className="font-mono text-[18px] tabular hover:underline">
                  {CENTRE.phone}
                </a>
              </dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={`https://t.me/${CENTRE.telegram}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-medium ring-1 ring-rule transition hover:ring-ink">
              Telegram
            </a>
            <a href={`https://www.instagram.com/${CENTRE.instagram}/`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-medium ring-1 ring-rule transition hover:ring-ink">
              Instagram
            </a>
          </div>
          <p className="mt-10 text-[13px] font-medium text-muted">{tc.route}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {routes.map((r) => (
              <a key={r.name} href={r.href} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-medium text-white transition hover:bg-ink-3">
                {r.name}
              </a>
            ))}
          </div>
        </div>
        <div className="notebook relative min-h-[360px] overflow-hidden rounded-[28px] bg-white ring-1 ring-rule lg:min-h-[480px]">
          {/* shown until the map loads, and if it cannot load */}
          <div className="absolute inset-0 grid place-items-center p-8 text-center" aria-hidden>
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-red text-white shadow-[var(--shadow-lift)]">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <p className="mt-4 text-[16px] font-medium">{CENTRE.address[lang]}</p>
              <p className="text-[14px] text-muted">{CENTRE.building[lang]}</p>
            </div>
          </div>
          <iframe
            title={tc.map}
            src={`https://yandex.uz/map-widget/v1/?text=${q}&z=16&lang=${lang === 'ru' ? 'ru_RU' : 'uz_UZ'}`}
            className="absolute inset-0 size-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </Wrap>
    </section>
  )
}

export function Closing() {
  const { t, book } = useSite()
  return (
    <section className="relative isolate flex min-h-[560px] items-center justify-center overflow-hidden px-4 py-24 text-center text-white md:min-h-[645px]">
      <img src="/photos/classroom.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" loading="lazy" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.35),rgb(0_0_0/0.62))]" />
      <div className="on-dark max-w-[720px]">
        <h2 className="display text-[38px] md:text-[60px]">{t.closing.title}</h2>
        <p className="mx-auto mt-5 max-w-[44ch] text-[18px] leading-relaxed text-white/85">{t.closing.text}</p>
        <div className="mt-9 flex justify-center">
          <Pill size="lg" tone="light" onClick={() => book()}>
            {t.closing.cta}
          </Pill>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  const { lang, t } = useSite()
  const links = ['directions', 'prices', 'groups', 'teachers', 'contacts'] as const
  return (
    <footer className="on-dark bg-ink pt-16 pb-10 text-white md:pt-20">
      <div className="mx-auto max-w-[1216px] px-4 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Logo dark className="text-[22px]" />
            <p className="mt-4 max-w-[30ch] text-[15px] text-white/60">{CENTRE.tagline[lang]}. {CENTRE.city[lang]}.</p>
          </div>
          <nav className="grid content-start gap-2.5" aria-label={t.nav.menu}>
            {links.map((k) => (
              <button key={k} onClick={() => scrollToId(k)} className="w-fit text-left text-[15px] text-white/80 hover:text-white">
                {t.nav[k]}
              </button>
            ))}
          </nav>
          <div className="grid content-start gap-2.5 text-[15px]">
            <a href={telHref(CENTRE.phone)} className="w-fit font-mono tabular text-white hover:underline">
              {CENTRE.phone}
            </a>
            <a href={`https://t.me/${CENTRE.telegram}`} target="_blank" rel="noreferrer" className="w-fit text-white/80 hover:text-white">
              Telegram
            </a>
            <a href={`https://www.instagram.com/${CENTRE.instagram}/`} target="_blank" rel="noreferrer" className="w-fit text-white/80 hover:text-white">
              Instagram
            </a>
            <a href={t.nav.otherHref} className="w-fit text-white/80 hover:text-white">
              {t.nav.otherLang}
            </a>
          </div>
        </div>
        <div className={cx('mt-14 flex flex-col gap-3 border-t border-white/15 pt-6 text-[13px] text-white/50 sm:flex-row sm:items-center sm:justify-between')}>
          <span>{t.footer.rights}</span>
          <span className="flex gap-5">
            <a href="/crm" className="hover:text-white">
              {t.nav.staff}
            </a>
            <span>{t.footer.made}</span>
          </span>
        </div>
      </div>
    </footer>
  )
}
