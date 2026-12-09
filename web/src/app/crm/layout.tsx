import type { Metadata } from 'next'
import { CrmShell } from '@/crm/Shell'

export const metadata: Metadata = { title: 'AKSIOMA CRM', robots: { index: false } }

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return <CrmShell>{children}</CrmShell>
}
