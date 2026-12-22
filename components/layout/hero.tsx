'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface HeroProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
}

const PROOFS = ['Plusieurs restaurants', 'Aucun jour imposé', 'Payé une fois en Mobile Money']

const PLATES = [
  { src: '/plat-2.png', cls: 'left-0 top-0 h-20 w-20 sm:h-28 sm:w-28', delay: '0s', label: 'Poulet braisé' },
  { src: '/plat-1.png', cls: 'right-0 top-16 h-20 w-20 sm:h-24 sm:w-24', delay: '1.4s', label: 'Pâte & sauce' },
  { src: '/plat-3.png', cls: 'right-6 bottom-0 hidden h-24 w-24 sm:block', delay: '2.6s', label: 'Sauce feuilles' },
]

export function Hero({ searchValue, onSearchChange }: HeroProps = {}) {
  const [internalSearch, setInternalSearch] = useState('')
  const router = useRouter()

  const isControlled = onSearchChange !== undefined
  const search = isControlled ? (searchValue ?? '') : internalSearch
  const setSearch = isControlled ? onSearchChange : setInternalSearch

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isControlled) {
      if (search.trim()) router.push(`/explorer?search=${encodeURIComponent(search.trim())}`)
      else router.push('/explorer')
    }
  }

  function scrollToContent() {
    const section = document.getElementById('hero-section')
    if (section) {
      window.scrollTo({ top: section.offsetHeight, behavior: 'smooth' })
    }
  }

  return (
    <section id="hero-section" className="relative overflow-hidden bg-primary-dark text-white">
      {/* Fond : dégradé vert, halo orange, trame discrète */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_80%_at_15%_0%,#2E7D40_0%,#1A5C2A_38%,#0F3D1A_78%)]" />
      <div aria-hidden className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.32),transparent_62%)]" />
      <div aria-hidden className="absolute inset-0 opacity-60 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.025)_0_2px,transparent_2px_14px)]" />

      <div className="relative z-10 max-w-content mx-auto px-6 pt-12 pb-20 md:pt-16 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-14 lg:gap-10 items-center">

        {/* ── Texte ── */}
        <div className="flex flex-col items-start gap-6 min-w-0">
          <Typewriter text="#LePassMultiResto" />

          <h1 className="juna-rise text-[40px] leading-[1.06] sm:text-5xl lg:text-[64px] font-bold tracking-tight" style={{ animationDelay: '80ms' }}>
            Un pass, plusieurs restos,{' '}
            <span className="text-[#FF8A5C]">
              les plats que vous{' '}
              <span className="relative inline-block">
                voulez.
                <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="absolute left-0 -bottom-2 h-3 w-full text-accent">
                  <path className="juna-draw" d="M3 11 C 70 3, 150 3, 297 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>

          <p className="juna-rise max-w-xl text-lg leading-relaxed text-white/80" style={{ animationDelay: '160ms' }}>
            Vous achetez votre Juna une seule fois. Ensuite, vous commandez quand vous avez faim,
            chez le restaurant de votre choix, parmi tous les plats que votre pass contient.
          </p>

          <ul className="juna-rise flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-white/85" style={{ animationDelay: '220ms' }}>
            {PROOFS.map(proof => (
              <li key={proof} className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
                </span>
                {proof}
              </li>
            ))}
          </ul>

          <div className="juna-rise flex flex-col sm:flex-row gap-3 w-full sm:w-auto" style={{ animationDelay: '280ms' }}>
            <Link
              href="/juna"
              className="group inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-white px-7 text-[15px] font-bold text-primary shadow-lg shadow-black/20 transition hover:bg-primary-surface"
            >
              Voir les pass Le Juna
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            </Link>
            <a
              href="https://discover.junaeats.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-white/25 px-6 text-[15px] font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
            >
              Comment ça marche
            </a>
          </div>

          {/* Recherche : abonnements, plats et prestataires restent accessibles */}
          <div className="juna-rise w-full max-w-xl pt-2" style={{ animationDelay: '340ms' }}>
            <p className="mb-2.5 text-xs font-medium text-white/60">
              Vous cherchez plutôt un plat, un prestataire ou un abonnement ?
            </p>
            <form
              onSubmit={handleSearch}
              className="flex items-center w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-white/20"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="ml-4 flex-shrink-0 text-text-light"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un plat, un prestataire, un abonnement..."
                aria-label="Rechercher un plat, un prestataire, un abonnement"
                className="flex-1 min-w-0 h-12 px-3 text-text-primary text-sm bg-transparent outline-none placeholder:text-text-light"
              />
              <button
                type="submit"
                className="h-12 px-5 bg-primary text-white text-sm font-semibold hover:bg-primary-light transition-colors flex-shrink-0"
              >
                Rechercher
              </button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <Link href="/explorer" className="font-medium text-white/75 underline-offset-4 hover:text-white hover:underline">
                Explorer les abonnements repas
              </Link>
              <a
                href="https://play.google.com/store/apps/details?id=com.junaeats.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-white/75 hover:text-white"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302L6.612 21.46l8.625-8.625zm3.183-3.183l2.83 1.624a1.001 1.001 0 0 1 0 1.736l-2.83 1.624L19.91 12l-2.328 2.328zM6.612 2.54l10.32 5.929-2.328 2.328-8.625-8.625z" />
                </svg>
                Application sur le Play Store
              </a>
            </div>
          </div>
        </div>

        {/* ── Visuel : le pass et ses plats ── */}
        <div aria-hidden className="juna-rise relative mx-auto h-[360px] w-full max-w-[460px] sm:h-[460px]" style={{ animationDelay: '200ms' }}>
          <div className="absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 sm:h-[420px] sm:w-[420px]" />
          <div className="absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.04]" />

          {PLATES.map(plate => (
            <div key={plate.src} className={`juna-float absolute z-20 ${plate.cls}`} style={{ animationDelay: plate.delay }}>
              <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-white/90 shadow-xl shadow-black/30">
                <Image src={plate.src} alt="" fill sizes="128px" className="object-cover" priority />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-primary shadow-md">
                {plate.label}
              </span>
            </div>
          ))}

          {/* Carte du pass (exemple illustratif) */}
          <div className="absolute left-1/2 top-1/2 z-10 w-[270px] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] sm:w-[290px]">
            <div className="relative overflow-hidden rounded-[22px] p-5 text-white shadow-2xl shadow-black/40 ring-1 ring-white/15 bg-[radial-gradient(120%_90%_at_0%_0%,#2E7D40_0%,#1A5C2A_45%,#0F3D1A_100%)]">
              <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.035)_0_2px,transparent_2px_10px)]" />
              <div className="absolute -right-14 -top-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.55),transparent_65%)]" />

              <div className="relative flex items-center gap-2.5">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                  <Image src="/juna-logo.png" alt="" width={26} height={26} className="object-contain" />
                </span>
                <span className="text-[11px] font-bold tracking-[0.12em] text-primary-surface">PASS LE JUNA</span>
                <span className="ml-auto h-6 w-8 rounded-md bg-gradient-to-br from-[#F7C9A9] to-[#E99B6B]" />
              </div>

              <div className="relative mt-6 flex items-end gap-3">
                <span className="text-7xl font-extrabold leading-none tracking-tight">6</span>
                <span className="pb-1.5 text-sm leading-tight text-[#D9ECD6]">plats à choisir<br />parmi 30</span>
              </div>

              <div className="relative mt-5 flex items-center gap-1.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className={`h-2 w-5 rounded-full ${i < 2 ? 'bg-white/25' : 'bg-white'}`} />
                ))}
                <span className="ml-auto text-xs font-semibold text-[#D9ECD6]">4 restants</span>
              </div>

              <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-dashed border-white/30 pt-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Valable</span>
                  <span className="text-sm font-semibold">30 jours</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Restaurants</span>
                  <span className="text-sm font-semibold">Plusieurs</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Payé une fois</span>
                  <span className="text-sm font-semibold">6 000 F</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="juna-float absolute bottom-8 left-0 z-30 hidden items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-text-primary shadow-xl shadow-black/25 sm:flex" style={{ animationDelay: '0.8s' }}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-surface text-primary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold">Plat reçu</span>
              <span className="text-[11px] text-text-secondary">Il vous en reste 4</span>
            </span>
          </div>
          <div className="juna-float absolute -top-2 left-[34%] z-30 hidden items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-text-primary shadow-xl shadow-black/25 sm:flex" style={{ animationDelay: '2s' }}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FDE7DE] text-[#B8380F]">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h18M8 3v4M16 3v4" /><rect x="3" y="5" width="18" height="16" rx="3" /></svg>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold">Demain, un autre resto</span>
              <span className="text-[11px] text-text-secondary">ou pas du tout, c&apos;est vous qui voyez</span>
            </span>
          </div>
        </div>
      </div>

      {/* Flèche scroll vers le bas */}
      <button
        onClick={scrollToContent}
        aria-label="Voir le contenu"
        className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1 group lg:flex"
      >
        <span className="text-white/45 text-xs font-medium tracking-wide group-hover:text-white/80 transition-colors">Découvrir</span>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="animate-bounce text-white/55 group-hover:text-white transition-colors">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </section>
  )
}

// Hashtag qui s'écrit lettre par lettre à l'arrivée sur la page.
function Typewriter({ text }: { text: string }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setCount(text.length); return }
    let i = 0
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      i += 1
      setCount(i)
      if (i < text.length) timer = setTimeout(tick, 85)
    }
    timer = setTimeout(tick, 450)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <p className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-4 py-2 text-base sm:text-lg font-bold tracking-tight text-[#D9ECD6]" aria-label={text}>
      <span aria-hidden className="relative">
        {/* Le texte complet, invisible, réserve la place : pas de saut de mise en page */}
        <span className="invisible">{text}</span>
        <span className="absolute inset-0 whitespace-nowrap">
          <span className="text-[#FF8A5C]">{text.slice(0, Math.min(count, 1))}</span>
          {text.slice(1, count)}
          <span className="juna-caret ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-[#FF8A5C]" />
        </span>
      </span>
    </p>
  )
}
