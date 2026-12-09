'use client'
/** First viewport: the promise and the actions on the left, the working diagnostic on the right, over exercise-book cells. */
import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import SplitText from '@/components/bits/SplitText'
import { scrollToId } from '@/components/SmoothScroll'
import { Pill } from '@/components/ui'
import { Diagnostic } from './Diagnostic'
import { useSite } from './state'

gsap.registerPlugin(useGSAP)

export function Hero() {
  const { lang, t, book } = useSite()
  const th = t.hero
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from('[data-hero-grid]', { opacity: 0, duration: 1.4 }, 0)
          .from('[data-hero-fade]', { y: 18, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.35)
          .from('[data-hero-stage]', { y: 40, scale: 0.97, opacity: 0, duration: 1.1, ease: 'back.out(1.25)' }, 0.2)
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} id="top" className="relative overflow-hidden bg-chalk pt-24 pb-14 md:pt-32 md:pb-20">
      <div
        data-hero-grid
        aria-hidden
        className="notebook pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_80%_at_75%_55%,black_20%,transparent_75%)]"
      />
      <div className="relative mx-auto grid max-w-[1216px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_480px] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_500px]">
        <div>
          <SplitText
            key={lang}
            tag="h1"
            text={th.title}
            splitType="lines"
            effect="rise"
            mask
            trigger="load"
            delay={40}
            duration={0.95}
            textAlign="left"
            className="display max-w-[14ch] text-[34px] sm:text-[52px] xl:text-[64px]"
          />
          <p data-hero-fade className="mt-5 max-w-[46ch] text-[17px] leading-[1.55] text-body md:mt-6 md:text-[19px]">
            {th.lead}
          </p>
          <div data-hero-fade className="mt-7 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
            <Pill size="lg" onClick={() => book()}>
              {th.primary}
            </Pill>
            <Pill size="lg" tone="light" onClick={() => scrollToId('prices')}>
              {th.secondary}
            </Pill>
          </div>
          <p data-hero-fade className="mt-6 flex items-center gap-2.5 text-[15px] text-muted">
            <span className="relative grid size-2.5 place-items-center" aria-hidden>
              <span className="absolute size-2.5 rounded-full bg-red [animation:breathe_2.4s_ease-out_infinite]" />
              <span className="size-2 rounded-full bg-red" />
            </span>
            {th.note}
          </p>
        </div>
        <div data-hero-stage>
          <Diagnostic />
        </div>
      </div>
    </section>
  )
}
