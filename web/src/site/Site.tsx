import type { Lang } from '@core/types'
import { HtmlLang } from '@/components/HtmlLang'
import { SmoothScroll } from '@/components/SmoothScroll'
import { Header } from './Header'
import { Hero } from './Hero'
import { AppChapter, Closing, Contacts, Faq, Footer } from './Outro'
import { Capsules, Directions, Groups, Method, Prices, Teachers } from './Sections'
import { SiteProvider } from './state'

export function Site({ lang }: { lang: Lang }) {
  return (
    <SiteProvider lang={lang}>
      <HtmlLang lang={lang} />
      <SmoothScroll />
      <Header />
      <main>
        <Hero />
        <Capsules />
        <Directions />
        <Method />
        <Prices />
        <Groups />
        <Teachers />
        <AppChapter />
        <Faq />
        <Contacts />
        <Closing />
      </main>
      <Footer />
    </SiteProvider>
  )
}
