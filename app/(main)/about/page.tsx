import Link from 'next/link'
import Image from 'next/image'
import type { Metadata } from 'next'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-jsonld'
import { Reveal } from '@/components/ui/reveal'
import nathanPortrait from '@/team/nathan-photo.jpg'
import juniorPortrait from '@/team/junior.jpg'
import frepelPortrait from '@/team/frepel.jpg'

const DESCRIPTION = 'Juna Eats vend le Juna : un pass repas valable chez plusieurs restaurants de votre ville. Payé une fois en Mobile Money, aucun jour imposé. Les abonnements repas restent disponibles.'

export const metadata: Metadata = {
  title: 'À propos',
  description: DESCRIPTION,
  keywords: 'à propos Juna Eats, le juna, pass repas, pass repas multi-restaurants, abonnement repas, restaurant partenaire, Junaeats, Bénin, Cotonou, Mobile Money',
  openGraph: {
    title: 'À propos de Juna Eats - Un pass, plusieurs restos, les plats que vous voulez',
    description: DESCRIPTION,
    url: 'https://junaeats.com/about',
    siteName: 'Juna Eats',
    locale: 'fr_FR',
    images: [{ url: '/juna-logo.png', width: 800, height: 400, alt: 'Juna Eats' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'À propos de Juna Eats',
    description: DESCRIPTION,
    images: ['/juna-logo.png'],
  },
  alternates: { canonical: 'https://junaeats.com/about' },
}

/* ── Contenu ── */

const VALUES: { title: string; text: string; icon: React.ReactNode }[] = [
  {
    title: 'Le choix, à chaque repas',
    text: 'Votre Juna contient des plats de plusieurs restaurants. Le même plat tous les jours ou un autre à chaque fois : c’est vous qui décidez.',
    icon: <path d="M3 11h18M5 11a7 7 0 0 0 14 0M12 4v3M8 5l1 2M16 5l-1 2" />,
  },
  {
    title: 'Aucun jour imposé',
    text: 'Vous mangez les jours que vous voulez et vous en sautez autant que vous voulez, tant que votre pass est valide.',
    icon: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  },
  {
    title: 'Un budget connu d’avance',
    text: 'Vous payez une seule fois en Mobile Money. Ensuite, chaque commande est simplement déduite de votre pass.',
    icon: <><rect x="2" y="6" width="20" height="13" rx="3" /><path d="M2 10h20M6 15h4" /></>,
  },
  {
    title: 'Rien à composer',
    text: 'Pas de formule à monter, pas de planning. Quand vous avez faim, vous choisissez un plat inclus et vous commandez.',
    icon: <path d="m5 12 4 4L19 6" />,
  },
  {
    title: 'Aucun plat perdu',
    text: 'Si un restaurant refuse ou annule votre commande, le plat revient sur votre Juna. Vous le recommandez où vous voulez.',
    icon: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  },
  {
    title: 'Toujours sous les yeux',
    text: 'Plats restants et date de fin sont affichés en permanence. Livraison ou retrait, selon ce que propose le restaurant.',
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  },
]

const STEPS = [
  { title: 'Vous achetez votre Juna', text: 'Dans l’application ou sur le site, en une fois, en Mobile Money.' },
  { title: 'Vous voyez tout ce qu’il contient', text: 'Tous les plats inclus, avec leurs restaurants.' },
  { title: 'Vous commandez quand vous avez faim', text: 'Un plat inclus, chez le restaurant de votre choix.' },
  { title: 'Vous montrez, vous confirmez', text: 'Vous présentez votre commande à la remise, puis vous confirmez la réception.' },
]

const EXAMPLE = [
  { label: 'Prix', value: '6 000 F', note: 'payés une seule fois' },
  { label: 'Plats', value: '6', note: 'à choisir parmi 30, chez plusieurs restaurants' },
  { label: 'Validité', value: '30 jours', note: 'vous mangez les jours que vous voulez' },
]

const LEARNED = {
  restaurants: [
    'Ils devaient créer eux-mêmes leurs formules et leurs abonnements. Ça prend du temps, et beaucoup n’y arrivaient pas.',
    'On leur demandait de baisser leurs prix pour rendre leurs offres attractives, alors qu’ils voulaient simplement vendre leurs plats.',
  ],
  clients: [
    'Beaucoup ne comprenaient pas directement ce qu’est un abonnement repas.',
    'L’abonnement oblige à suivre chaque jour prévu, même malade, en déplacement ou indisponible.',
    'On reste limité aux plats d’un seul restaurant, même le jour où on a envie d’autre chose.',
  ],
}

const COMPARE: [string, string, string][] = [
  ['Restaurants', 'Un seul', 'Plusieurs'],
  ['Jours', 'Fixés à l’avance', 'Libres'],
  ['Plats', 'Ceux d’un restaurant', 'Une sélection de plusieurs'],
  ['Pour le restaurant', 'Créer et gérer ses formules', 'Ajouter ses plats, c’est tout'],
]

const FOR_RESTAURANTS = [
  { title: 'Vous ajoutez vos plats', text: 'Comme vous le faites déjà sur Juna Eats. Aucune formule à créer, aucun prix à négocier.' },
  { title: 'Juna Eats compose les pass', text: 'Nous choisissons les plats qui entrent dans chaque Juna et nous le vendons.' },
  { title: 'Vous recevez des commandes normales', text: 'De clients qui ont déjà payé leurs repas, et qui découvrent votre cuisine.' },
  { title: 'Vous êtes payé chaque soir', text: 'En une fois, pour toutes vos commandes livrées du jour : 95 % du prix de chaque plat.' },
]

const TEAM = [
  { name: 'Nathan VOGLOSSOU', role: 'Cofondateur & CEO', specialty: 'Direction · Développement · Vente', portrait: nathanPortrait },
  { name: 'Junior AZONNOUDO', role: 'Cofondateur & CTO', specialty: 'Direction technique · Développement', portrait: juniorPortrait },
  { name: 'Frepel ASSAN', role: 'Cofondateur & CMO', specialty: 'Communication · Réseaux sociaux', portrait: frepelPortrait },
]

/* ── Petits composants ── */

function Eyebrow({ children, light, center }: { children: React.ReactNode; light?: boolean; center?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] mb-4 ${light ? 'text-[#D9ECD6]' : 'text-primary'} ${center ? 'justify-center' : ''}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      {children}
    </p>
  )
}

function Check({ className = '' }: { className?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="m5 12 4 4L19 6" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5" aria-hidden>
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  )
}

export default function AboutPage() {
  return (
    <>
    <BreadcrumbJsonLd items={[
      { name: 'Accueil', url: 'https://junaeats.com' },
      { name: 'À propos', url: 'https://junaeats.com/about' },
    ]} />
    <div className="flex flex-col">

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-primary-dark text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_90%_at_50%_0%,#2E7D40_0%,#1A5C2A_40%,#0F3D1A_80%)]" />
        <div aria-hidden className="absolute -left-40 bottom-[-220px] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.28),transparent_62%)]" />
        <div aria-hidden className="absolute inset-0 opacity-60 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.025)_0_2px,transparent_2px_14px)]" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 pt-20 pb-24 md:pt-28 md:pb-32 flex flex-col items-center text-center">
          <div className="juna-rise"><Eyebrow light>À propos de Juna Eats</Eyebrow></div>
          <h1 className="juna-rise text-4xl sm:text-5xl md:text-[64px] font-bold leading-[1.06] tracking-tight" style={{ animationDelay: '80ms' }}>
            Bien manger,{' '}
            <span className="text-[#FF8A5C]">
              sans vous prendre la{' '}
              <span className="relative inline-block">
                tête.
                <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="absolute left-0 -bottom-2 h-3 w-full text-accent">
                  <path className="juna-draw" d="M3 11 C 70 3, 150 3, 297 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>
          <p className="juna-rise mt-8 max-w-2xl text-lg md:text-xl leading-relaxed text-white/80" style={{ animationDelay: '160ms' }}>
            Juna Eats vend <strong className="font-semibold text-white">le Juna</strong> : un pass repas valable chez
            plusieurs restaurants et cuisiniers de votre ville. Vous l&apos;achetez une fois, puis vous commandez
            ce que vous voulez, chez qui vous voulez, quand vous voulez, jusqu&apos;à la fin de votre pass.
          </p>

          <div className="juna-rise mt-10 grid w-full max-w-2xl grid-cols-3 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-sm" style={{ animationDelay: '240ms' }}>
            {[
              { big: '1', small: 'seul paiement' },
              { big: 'Plusieurs', small: 'restaurants' },
              { big: '0', small: 'jour imposé' },
            ].map((item, i) => (
              <div key={item.small} className={`flex flex-col items-center gap-1 px-3 py-5 ${i > 0 ? 'border-l border-white/15' : ''}`}>
                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">{item.big}</span>
                <span className="text-xs sm:text-sm text-white/70">{item.small}</span>
              </div>
            ))}
          </div>

          <div className="juna-rise mt-10 flex flex-col sm:flex-row gap-3 w-full sm:w-auto" style={{ animationDelay: '320ms' }}>
            <Link href="/juna" className="group inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-white px-7 text-[15px] font-bold text-primary shadow-lg shadow-black/20 transition hover:bg-primary-surface">
              Voir les pass Le Juna <Arrow />
            </Link>
            <a href="#valeur" className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/25 px-6 text-[15px] font-semibold text-white transition hover:border-white/50 hover:bg-white/5">
              Ce que le Juna change
            </a>
          </div>
        </div>
      </section>

      {/* ── PROPOSITION DE VALEUR ── */}
      <section id="valeur" className="scroll-mt-16 bg-white py-20 md:py-28">
        <div className="max-w-content mx-auto px-6">
          <Reveal className="max-w-3xl">
            <Eyebrow>Notre proposition</Eyebrow>
            <h2 className="text-3xl md:text-5xl font-bold text-text-primary leading-[1.1] tracking-tight">
              Vos repas payés d&apos;avance.{' '}
              <span className="text-primary">Le choix, lui, reste à vous.</span>
            </h2>
            <p className="mt-6 max-w-2xl text-base md:text-lg leading-relaxed text-text-secondary">
              Un Juna couvre un nombre de plats défini, choisis parmi une sélection de plusieurs restaurants,
              et il est valable pendant une durée donnée. Selon le pass, il peut aussi inclure des jus,
              boissons, desserts ou compléments.
            </p>
          </Reveal>

          <div className="mt-14 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {VALUES.map((value, i) => (
                <Reveal key={value.title} delay={(i % 2) * 90}>
                  <article className="group h-full rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_14px_40px_-18px_rgba(26,92,42,0.35)]">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-surface text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{value.icon}</svg>
                    </span>
                    <h3 className="mt-5 text-lg font-semibold text-text-primary">{value.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">{value.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            {/* Exemple de pass */}
            <Reveal className="lg:sticky lg:top-24">
              <aside className="relative overflow-hidden rounded-[24px] p-7 text-white shadow-2xl shadow-primary/30 bg-[radial-gradient(120%_90%_at_0%_0%,#2E7D40_0%,#1A5C2A_45%,#0F3D1A_100%)]">
                <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.035)_0_2px,transparent_2px_10px)]" />
                <div aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.5),transparent_65%)]" />
                <div className="relative">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white">
                      <Image src="/juna-logo.png" alt="" width={26} height={26} className="object-contain" />
                    </span>
                    <span className="text-[11px] font-bold tracking-[0.14em] text-primary-surface">EXEMPLE DE JUNA</span>
                  </div>
                  <dl className="mt-7 flex flex-col">
                    {EXAMPLE.map(row => (
                      <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-dashed border-white/25 py-4 first:pt-0">
                        <dt className="text-[11px] uppercase tracking-wide text-[#A9CCA6]">{row.label}</dt>
                        <dd className="text-right">
                          <span className="block text-2xl font-extrabold tracking-tight">{row.value}</span>
                          <span className="block text-xs text-[#D9ECD6]">{row.note}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 text-sm leading-relaxed text-white/80">
                    À la fin, le pass expire à la date prévue. Vous en reprenez un quand vous voulez.
                  </p>
                  <Link href="/juna" className="group mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-primary transition hover:bg-primary-surface">
                    Voir les pass disponibles <Arrow />
                  </Link>
                  <p className="mt-4 text-[11px] leading-relaxed text-white/55">
                    Exemple illustratif. Le prix, les plats, le type de repas et la durée sont fixés par Juna Eats pour chaque pass.
                  </p>
                </div>
              </aside>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ── */}
      <section className="bg-primary-surface py-20 md:py-24">
        <div className="max-w-content mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto">
            <Eyebrow center>Comment ça marche</Eyebrow>
            <h2 className="text-3xl md:text-4xl font-bold text-text-primary leading-tight tracking-tight">
              Aussi simple que passer une commande.
            </h2>
          </Reveal>
          <ol className="relative mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
            <span aria-hidden className="absolute left-[12%] right-[12%] top-6 hidden h-px border-t-2 border-dashed border-primary/25 lg:block" />
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal delay={i * 110} className="relative flex flex-col items-center text-center">
                  <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-base font-bold text-white shadow-[0_0_0_8px_#EEF5F0]">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-semibold text-text-primary">{step.title}</h3>
                  <p className="mt-2 max-w-[240px] text-sm leading-relaxed text-text-secondary">{step.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── POURQUOI LE JUNA ── */}
      <section className="bg-[#F7F5EF] py-20 md:py-28">
        <div className="max-w-content mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-12 lg:gap-20">
            <Reveal className="lg:sticky lg:top-24 self-start">
              <Eyebrow>Pourquoi le Juna</Eyebrow>
              <h2 className="text-3xl md:text-5xl font-bold text-text-primary leading-[1.1] tracking-tight">
                Au départ, l&apos;abonnement.{' '}
                <span className="text-primary">Sur le terrain, ses limites.</span>
              </h2>
              <p className="mt-6 text-base leading-relaxed text-text-secondary">
                Juna Eats est né d&apos;une idée simple : s&apos;abonner aux repas des cuisiniers proches de chez soi,
                pour ne plus se demander chaque jour quoi manger. L&apos;application fonctionne, des restaurants
                et des clients l&apos;utilisent. Et sur le terrain, nous avons vu ce qui bloquait.
              </p>
            </Reveal>

            <div className="flex flex-col gap-5">
              {([
                ['Côté restaurants', LEARNED.restaurants],
                ['Côté clients', LEARNED.clients],
              ] as const).map(([title, items], i) => (
                <Reveal key={title} delay={i * 100}>
                  <div className="rounded-2xl border border-[#E6E1D5] bg-white p-6 md:p-7">
                    <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-text-secondary">{title}</h3>
                    <ul className="mt-4 flex flex-col gap-3.5">
                      {items.map(item => (
                        <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-text-primary">
                          <span aria-hidden className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#FDE7DE] text-[#B8380F]">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}

              <Reveal>
                <blockquote className="rounded-2xl bg-primary p-7 md:p-8 text-white">
                  <p className="text-xl md:text-2xl font-semibold leading-snug">
                    L&apos;idée de départ reste la bonne : aider les gens à bien manger sans se prendre la tête.
                    C&apos;est la forme qu&apos;il fallait changer.
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-white/75">
                    Nous avons donc remplacé l&apos;abonnement chez un seul restaurant par un pass valable chez plusieurs : le Juna.
                  </p>
                </blockquote>
              </Reveal>
            </div>
          </div>

          {/* Avant / après */}
          <Reveal className="mt-16">
            <div className="overflow-hidden rounded-2xl border border-[#E6E1D5] bg-white">
              <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] text-sm">
                <div className="px-4 py-4 md:px-6" />
                <div className="px-4 py-4 md:px-6 text-xs font-bold uppercase tracking-wide text-text-secondary">Abonnement</div>
                <div className="bg-primary px-4 py-4 md:px-6 text-xs font-bold uppercase tracking-wide text-white">Le Juna</div>
                {COMPARE.map(([label, before, after]) => (
                  <div key={label} className="contents">
                    <div className="border-t border-[#EFEBE2] px-4 py-4 md:px-6 font-semibold text-text-primary">{label}</div>
                    <div className="border-t border-[#EFEBE2] px-4 py-4 md:px-6 text-text-secondary">{before}</div>
                    <div className="flex items-start gap-2 border-t border-primary/10 bg-primary-surface px-4 py-4 md:px-6 font-semibold text-primary">
                      <Check className="mt-1 flex-shrink-0" />
                      {after}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 text-center text-sm leading-relaxed text-text-secondary">
              Vous préférez un prestataire unique ? Les abonnements repas et les formules sur mesure restent disponibles.{' '}
              <Link href="/explorer" className="font-semibold text-primary underline-offset-4 hover:underline">Explorer les abonnements</Link>
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── POUR LES RESTAURANTS ── */}
      <section className="relative overflow-hidden bg-primary-dark py-20 md:py-28 text-white">
        <div aria-hidden className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.22),transparent_62%)]" />
        <div className="relative max-w-content mx-auto px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-12 lg:gap-20 items-start">
          <Reveal>
            <Eyebrow light>Pour les restaurants</Eyebrow>
            <h2 className="text-3xl md:text-5xl font-bold leading-[1.1] tracking-tight">
              Vendre vos plats.{' '}
              <span className="text-[#FF8A5C]">Rien de plus.</span>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-white/75">
              Les cuisiniers et restaurateurs locaux méritent une vraie vitrine, sans casser leurs prix.
              Avec le Juna, vous êtes mis en avant auprès de clients qui ont déjà payé leurs repas.
            </p>
            <div className="mt-8 inline-flex items-baseline gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-6 py-5">
              <span className="text-5xl font-extrabold tracking-tight">95 %</span>
              <span className="text-sm leading-snug text-white/75">du prix de chacun de<br />vos plats livrés</span>
            </div>
            <div className="mt-8">
              <Link href="/auth/provider/register" className="group inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-white px-7 text-[15px] font-bold text-primary transition hover:bg-primary-surface">
                Devenir prestataire <Arrow />
              </Link>
            </div>
          </Reveal>

          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FOR_RESTAURANTS.map((item, i) => (
              <li key={item.title}>
                <Reveal delay={(i % 2) * 90} className="h-full">
                  <div className="h-full rounded-2xl border border-white/10 bg-white/[0.05] p-6 transition hover:bg-white/[0.08]">
                    <span className="text-sm font-bold text-[#FF8A5C]">0{i + 1}</span>
                    <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">{item.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── L'ÉQUIPE ── */}
      <section aria-labelledby="team-title" className="bg-[#F7F5EF] py-20 md:py-28">
        <div className="max-w-content mx-auto px-6">
          <Reveal className="max-w-2xl mx-auto text-center mb-12 md:mb-16">
            <Eyebrow center>L&apos;équipe</Eyebrow>
            <h2 id="team-title" className="text-4xl md:text-5xl font-bold text-text-primary leading-[1.15] tracking-tight">
              Les visages derrière{' '}
              <span className="font-serif font-normal italic text-primary">Juna Eats.</span>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-text-secondary">
              Trois cofondateurs à plein temps, entre la technique, le produit, la vente et la communication.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-6 lg:gap-10">
            {TEAM.map(({ name, role, specialty, portrait }, i) => (
              <Reveal key={name} delay={i * 110}>
                <article className="group min-w-0">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#E9E5DC]">
                    <Image
                      src={portrait}
                      alt={`Portrait de ${name}`}
                      fill
                      placeholder="blur"
                      sizes="(min-width: 1280px) 384px, (min-width: 768px) 33vw, 100vw"
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  </div>
                  <div className="pt-6">
                    <h3 className="text-xl lg:text-2xl font-semibold tracking-tight text-text-primary">{name}</h3>
                    <p className="mt-2 text-sm font-semibold text-primary">{role}</p>
                    <p className="mt-2 text-xs leading-5 text-text-secondary">{specialty}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT DIRECT ── */}
      <section aria-labelledby="founder-contact-title" className="bg-white py-16 md:py-24">
        <div className="max-w-content mx-auto px-6">
          <Reveal className="max-w-3xl mx-auto text-center">
            <Eyebrow center>On en parle ?</Eyebrow>
            <h2 id="founder-contact-title" className="text-3xl md:text-5xl font-bold text-text-primary leading-tight tracking-tight">
              Parlons de{' '}
              <span className="font-serif font-normal italic text-primary">Juna Eats.</span>
            </h2>
            <p className="mt-6 max-w-xl mx-auto text-base leading-8 text-text-secondary">
              Une question, une idée, une envie de contribuer à l&apos;aventure ?
              Vous pouvez m&apos;appeler ou m&apos;écrire directement. C&apos;est moi qui vous réponds.
            </p>
            <div className="mt-7 inline-flex items-center gap-3 text-left">
              <Image src={nathanPortrait} alt="Nathan VOGLOSSOU" width={48} height={48} className="h-12 w-12 rounded-full object-cover object-top" />
              <div>
                <p className="text-sm font-semibold text-text-primary">Nathan VOGLOSSOU</p>
                <p className="mt-1 text-xs text-text-secondary">Cofondateur & CEO de Juna Eats</p>
              </div>
            </div>
          </Reveal>

          <div className="mt-10 md:mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
            {[
              {
                label: 'Appelez-moi',
                value: '+229 01 52 20 26 28',
                action: 'Passer un appel',
                href: 'tel:+2290152202628',
                external: false,
                icon: <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.79a2 2 0 0 1-.45 2.11L8.08 9.89a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.89.34 1.83.57 2.79.69A2 2 0 0 1 22 16.92z" /></svg>,
              },
              {
                label: 'Sur WhatsApp',
                value: '+229 01 52 20 26 28',
                action: 'Ouvrir la discussion',
                href: 'https://wa.me/2290152202628',
                external: true,
                icon: <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.89 11.89 0 0 0 12.05 0C5.47 0 .11 5.35.1 11.94a11.9 11.9 0 0 0 1.6 5.97L0 24l6.24-1.64a11.96 11.96 0 0 0 5.8 1.48h.01c6.59 0 11.95-5.36 11.95-11.95a11.87 11.87 0 0 0-3.48-8.41zM12.05 21.82a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.7.97.99-3.61-.24-.37a9.88 9.88 0 0 1-1.52-5.28c0-5.47 4.45-9.92 9.93-9.92a9.86 9.86 0 0 1 7.02 2.91 9.87 9.87 0 0 1 2.9 7.02c0 5.48-4.45 9.93-9.97 9.87zm5.44-7.44c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.3 1.27.48 1.71.62.72.23 1.37.2 1.89.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35z" /></svg>,
              },
              {
                label: 'Par e-mail',
                value: 'n969601@gmail.com',
                action: 'Écrivez-moi',
                href: 'mailto:n969601@gmail.com',
                external: false,
                icon: <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m3 7 9 6 9-6" /></svg>,
              },
            ].map(({ label, value, action, href, external, icon }) => (
              <a
                key={href}
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="group min-w-0 rounded-2xl bg-primary-surface p-6 lg:p-8 transition-colors hover:bg-[#E2EEE5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary">{icon}</span>
                <h3 className="mt-6 text-lg font-semibold text-text-primary">{label}</h3>
                <p className="mt-2 break-words text-sm text-text-secondary">{value}</p>
                <span className="mt-7 flex items-center justify-between gap-3 text-sm font-semibold text-primary">
                  {action}
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section className="relative overflow-hidden bg-primary-dark py-24 text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_100%_at_50%_100%,#2E7D40_0%,#0F3D1A_70%)]" />
        <div aria-hidden className="absolute inset-0 opacity-60 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.025)_0_2px,transparent_2px_14px)]" />
        <Reveal className="relative z-10 max-w-content mx-auto px-6 flex flex-col items-center text-center gap-8">
          <div className="flex flex-col items-center">
            <Eyebrow light center>Rejoindre Juna Eats</Eyebrow>
            <h2 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight">
              Un Juna, plusieurs restos,<br className="hidden sm:block" />{' '}
              <span className="text-[#FF8A5C]">les plats que vous voulez.</span>
            </h2>
            <p className="mt-5 max-w-lg text-base md:text-lg leading-relaxed text-white/70">
              Choisissez votre pass, payez une fois, et commandez quand l&apos;envie vous prend.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link href="/juna" className="group inline-flex h-14 items-center gap-2.5 rounded-2xl bg-white px-8 text-sm font-bold text-primary shadow-lg shadow-black/20 transition hover:bg-primary-surface">
              Voir les pass Le Juna <Arrow />
            </Link>
            <Link href="/auth/register" className="inline-flex h-14 items-center rounded-2xl border border-white/25 px-6 text-sm font-semibold text-white transition hover:border-white/45 hover:bg-white/5">
              Créer mon compte
            </Link>
          </div>

          <p className="text-sm text-white/55">
            Ou{' '}
            <Link href="/explorer" className="font-medium text-white/80 underline underline-offset-4 hover:text-white">explorez les abonnements repas</Link>
            . Création de compte gratuite, paiement en Mobile Money.
          </p>
        </Reveal>
      </section>

    </div>
    </>
  )
}
