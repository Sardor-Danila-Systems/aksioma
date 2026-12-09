'use client'
import { useEffect } from 'react'

/** The root layout is shared by both languages; this keeps <html lang> right for screen readers and hyphenation. */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    document.documentElement.lang = lang
    return () => {
      document.documentElement.lang = 'ru'
    }
  }, [lang])
  return null
}
