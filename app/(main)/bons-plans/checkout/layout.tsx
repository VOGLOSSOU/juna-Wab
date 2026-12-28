import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Payer ma commande — Les Bons plans', robots: { index: false, follow: false } }
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
