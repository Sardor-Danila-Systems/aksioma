import type { Metadata } from 'next'
import { Site } from '@/site/Site'
import { SITE } from '@/site/text'

export const metadata: Metadata = { title: SITE.uz.meta.title, description: SITE.uz.meta.description, alternates: { languages: { ru: '/' } } }

export default function Page() {
  return <Site lang="uz" />
}
