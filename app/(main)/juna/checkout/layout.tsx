import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Acheter mon pass — Le Juna', robots: { index: false, follow: false } }
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
