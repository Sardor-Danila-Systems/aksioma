import '@fontsource-variable/unbounded'
import '@fontsource-variable/golos-text'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'AKSIOMA — математика и английский в Самарканде',
  description: 'Подготовка к DTM, Milliy sertifikat, SAT, IELTS и CEFR. Группы до 12 человек, первый урок бесплатно.',
  icons: { icon: '/mark.svg' },
}

export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
