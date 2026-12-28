'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

export const DISCOVERY_CARDS = [
  {
    id: 'juna', label: 'Le Juna', eyebrow: '#LePassMultiResto',
    title: 'Un pass, plusieurs restos, ', accent: 'les plats que vous voulez.',
    details: ['Un seul paiement', 'Plusieurs restaurants'],
    cta: 'Voir les pass', href: '/juna',
  },
  {
    id: 'bon-plans', label: 'Bons plans', eyebrow: 'LES BONS PLANS',
    title: 'Votre prochain ', accent: 'bon plan.',
    details: ['Une commande, sans engagement', 'Avec ou sans suppléments'],
    cta: 'Voir les Bons plans', href: '/bons-plans',
  },
] as const

const SLIDES = [1, 0, 1, 0] as const
const PHOTO_ROOT = '/images/discovery/'

function Arrow({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export function DiscoveryCard({ index, active, priority = false }: { index: number; active: boolean; priority?: boolean }) {
  const card = DISCOVERY_CARDS[index]
  const bonPlan = index === 1
  return (
    <article data-discovery-card={card.id} aria-hidden={!active}
      className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl p-5 text-white lg:min-h-[440px] lg:rounded-[32px] lg:p-10 xl:p-14"
      style={{ background: bonPlan
        ? 'linear-gradient(135deg, #A52D0D, #E44516, #F4521E)'
        : 'radial-gradient(160% 160% at 0% 0%, #2E7D40 0%, #1A5C2A 45%, #0F3D1A 100%)' }}>
      {bonPlan ? <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-[70px] h-[270px] w-[270px] rounded-full border-[40px] border-white/10 lg:-right-28 lg:-top-40 lg:h-[620px] lg:w-[620px] lg:border-[80px]" /> : <>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.04)_0_2px,transparent_2px_10px)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-[70px] -top-20 h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.5),transparent)] lg:-right-28 lg:-top-36 lg:h-[520px] lg:w-[520px]" />
      </>}
      <div className="relative grid flex-1 grid-cols-[minmax(0,1fr)_104px] items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <p className={`text-[13px] font-extrabold lg:text-base ${bonPlan ? 'text-[#FFE8D5]' : 'text-[#D9ECD6]'}`}>{card.eyebrow}</p>
          <h2 className="mt-2.5 text-[22px] font-extrabold leading-[1.12] tracking-[-0.5px] lg:mt-5 lg:max-w-[700px] lg:text-[48px] lg:leading-[1.08] lg:tracking-[-1.5px] xl:text-[56px]">
            {card.title}<span className={bonPlan ? 'text-[#FFE8D5]' : 'text-[#FF8A5C]'}>{card.accent}</span>
          </h2>
        </div>
        <div aria-hidden="true" className="relative h-[120px] w-[104px] lg:h-[180px] lg:w-[300px] xl:w-[340px]">
          <div className="relative h-[120px] w-[104px] origin-top-left lg:absolute lg:left-5 lg:top-2 lg:scale-[2.5] xl:left-10">
          {bonPlan ? <div className="absolute inset-x-[3px] inset-y-1.5 rotate-[4.58deg] rounded-[20px] bg-[#FFF7EC] p-1 shadow-[0_6px_14px_rgba(92,22,0,0.25)]">
            <div className="relative h-full w-full overflow-hidden rounded-2xl"><Image src={`${PHOTO_ROOT}onboarding-attieke-poulet.webp`} alt="" fill sizes="(min-width: 1024px) 260px, 104px" className="object-cover" /></div>
          </div> : [
            { src: 'onboarding-plat-2.webp', size: 74, style: { right: 0, top: 0 } },
            { src: 'onboarding-plat-1.webp', size: 56, style: { left: 0, top: 46 } },
            { src: 'onboarding-plat-3.webp', size: 58, style: { right: 4, top: 62 } },
          ].map(photo => <div key={photo.src} className="absolute overflow-hidden rounded-full border-[3px] border-white bg-white shadow-[0_6px_14px_rgba(0,0,0,0.25)]" style={{ width: photo.size, height: photo.size, ...photo.style }}>
            <Image src={`${PHOTO_ROOT}${photo.src}`} alt="" fill sizes="(min-width: 1024px) 185px, 74px" priority={priority} className="object-cover" />
          </div>)}
          </div>
        </div>
      </div>
      <div className="relative mt-3.5 space-y-1.5 text-[12.5px] font-semibold text-white/[0.88] lg:mt-6 lg:text-base">
        {card.details.map(detail => <p key={detail}>{detail}</p>)}
      </div>
      <Link href={card.href} tabIndex={active ? 0 : -1}
        className="relative mt-4 inline-flex min-h-[46px] w-fit max-w-full items-center gap-2 rounded-[14px] bg-white px-[18px] py-[13px] text-sm font-extrabold text-primary transition lg:mt-6 lg:min-h-14 lg:px-6 lg:py-4 lg:text-base hover:bg-primary-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
        <span>{card.cta}</span><Arrow className="shrink-0" />
      </Link>
    </article>
  )
}

export function DiscoveryCarousel() {
  const [position, setPosition] = useState(1)
  const [animate, setAnimate] = useState(true)
  const [moving, setMoving] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(true)
  const [visible, setVisible] = useState(true)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const active = SLIDES[position]

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReducedMotion(media.matches)
    const visibility = () => setVisible(document.visibilityState !== 'hidden')
    motion(); visibility()
    media.addEventListener('change', motion)
    document.addEventListener('visibilitychange', visibility)
    return () => { media.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility) }
  }, [])

  useEffect(() => {
    if (reducedMotion || !visible || paused || hovered || focused || dragging || moving || !animate) return
    const timer = setTimeout(() => { setMoving(true); setPosition(current => current + 1) }, 6000)
    return () => clearTimeout(timer)
  }, [position, reducedMotion, visible, paused, hovered, focused, dragging, moving, animate])

  useEffect(() => {
    if (!reducedMotion) return
    setMoving(false)
    setAnimate(false)
    setPosition(current => current === 3 ? 1 : current === 0 ? 2 : current)
  }, [reducedMotion])

  useEffect(() => {
    if (animate) return
    let second = 0
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setAnimate(true)) })
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second) }
  }, [animate])

  function move(direction: number) {
    if (moving) return
    if (reducedMotion) {
      setAnimate(false)
      setPosition(active === 0 ? 2 : 1)
    } else {
      setAnimate(true); setMoving(true); setPosition(current => current + direction)
    }
  }

  return (
    <section aria-label="Le Juna et les Bons plans" aria-roledescription="carrousel" className="mx-auto w-full max-w-[640px] lg:max-w-content">
      <div className="overflow-hidden rounded-3xl lg:rounded-[32px]"
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
        <div data-discovery-track className={`flex items-stretch ${animate && !reducedMotion ? 'transition-transform duration-[450ms] ease-in-out' : ''}`}
          style={{ transform: `translateX(-${position * 100}%)`, touchAction: 'pan-y' }}
          onTransitionEnd={event => {
            if (event.target !== event.currentTarget || event.propertyName !== 'transform') return
            if (position === 3 || position === 0) { setAnimate(false); setPosition(position === 3 ? 1 : 2) }
            setMoving(false)
          }}
          onPointerDown={event => { pointer.current = { x: event.clientX, y: event.clientY }; swiped.current = false; setDragging(true) }}
          onPointerMove={event => { if (pointer.current && Math.abs(event.clientX - pointer.current.x) > 40 && Math.abs(event.clientX - pointer.current.x) > Math.abs(event.clientY - pointer.current.y)) swiped.current = true }}
          onPointerCancel={() => { pointer.current = null; setDragging(false) }}
          onPointerUp={event => {
            const start = pointer.current; pointer.current = null; setDragging(false)
            if (!start) return
            const dx = event.clientX - start.x, dy = event.clientY - start.y
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; move(dx < 0 ? 1 : -1) }
          }}
          onClickCapture={event => { if (swiped.current) { event.preventDefault(); event.stopPropagation(); swiped.current = false } }}>
          {SLIDES.map((index, slide) => <div key={slide} className="flex w-full min-w-0 shrink-0 basis-full" role="group" aria-roledescription="diapositive" aria-label={`${index + 1} sur 2`} aria-hidden={slide !== position}>
            <DiscoveryCard index={index} active={slide === position} priority={slide === 1} />
          </div>)}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2 lg:mt-5 lg:gap-3" aria-label="Choisir une offre">
        {DISCOVERY_CARDS.map((card, index) => <button key={card.id} type="button" aria-pressed={active === index}
          onClick={() => { if (active !== index) move(1) }}
          className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-[7px] rounded-full border px-3 py-2.5 text-[12.5px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active === index ? (index === 0 ? 'border-primary bg-primary text-white' : 'border-accent bg-accent text-white') : 'border-border bg-white text-text-secondary'}`}>
          {active === index ? <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full border-2 border-current p-0.5"><span className="block h-full w-full rounded-full bg-current" /></span> : <Arrow className={index === 0 ? 'text-primary' : 'text-accent'} />}
          {card.label}
        </button>)}
        {!reducedMotion && <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Reprendre le défilement' : 'Mettre le défilement en pause'} aria-pressed={paused}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-surface-grey focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          {paused ? <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="m8 5 11 7-11 7z" /></svg> : <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg>}
        </button>}
      </div>
    </section>
  )
}
