import type { Metadata } from 'next'
import { Site } from '@/site/Site'
import { SITE } from '@/site/text'

export const metadata: Metadata = { title: SITE.ru.meta.title, description: SITE.ru.meta.description, alternates: { languages: { uz: '/uz' } } }

export default function Page() {
  return <Site lang="ru" />
}
