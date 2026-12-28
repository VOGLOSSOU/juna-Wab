'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useHomeSearchStore } from '@/lib/store/home-search'

export function HeaderSearchForm({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const router = useRouter()
  const query = useHomeSearchStore(state => state.query)
  const setQuery = useHomeSearchStore(state => state.setQuery)
  const [draft, setDraft] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const onHome = pathname === '/'
  const value = onHome ? query : draft

  useEffect(() => { input.current?.focus() }, [])

  return (
    <form id="header-search-form" role="search" aria-label="Recherche sur Juna Eats"
      className="absolute inset-x-0 top-0 mx-auto flex h-16 max-w-content items-center gap-2 bg-white px-4 sm:gap-3 sm:px-6"
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }}
      onSubmit={event => {
        event.preventDefault()
        if (!onHome) router.push(value.trim() ? `/explorer?search=${encodeURIComponent(value.trim())}` : '/explorer')
        onClose()
      }}>
      <div className="flex h-11 min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-primary/30 bg-background focus-within:ring-2 focus-within:ring-primary/20">
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-3 shrink-0 text-primary"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" strokeLinecap="round" /></svg>
        <input ref={input} type="search" value={value}
          onChange={event => onHome ? setQuery(event.target.value) : setDraft(event.target.value)}
          placeholder="Rechercher un plat, un prestataire, un abonnement..."
          aria-label="Rechercher un plat, un prestataire, un abonnement"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-text-primary outline-none" />
      </div>
      <button type="submit" aria-label="Lancer la recherche" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white hover:bg-primary-light sm:w-auto sm:gap-2 sm:px-5">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className="hidden text-sm font-semibold sm:inline">Rechercher</span>
      </button>
      <button type="button" onClick={onClose} aria-label="Fermer la recherche" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-secondary hover:bg-surface-grey">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M6 18 18 6" strokeLinecap="round" /></svg>
      </button>
    </form>
  )
}
