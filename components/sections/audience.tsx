import Link from 'next/link'
import { Reveal } from '@/components/ui/reveal'

/* ── Personnages illustrés (SVG maison, aucune image externe) ── */

type Hair = 'afro' | 'short' | 'wrap' | 'cap' | 'bun'
type Outfit = 'hoodie' | 'polo' | 'suit' | 'boubou' | 'tee'
type Prop = 'books' | 'laptop' | 'briefcase' | 'badge' | 'suitcase' | null

interface CharacterProps {
  skin: string
  hair: Hair
  hairColor?: string
  outfit: Outfit
  top: string
  accent?: string
  prop?: Prop
  glasses?: boolean
  className?: string
}

const INK = '#1A1A1A'

export function Character({ skin, hair, hairColor = '#1E140E', outfit, top, accent = '#F4521E', prop = null, glasses = false, className = '' }: CharacterProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {/* ombre au sol */}
      <ellipse cx="100" cy="196" rx="62" ry="6" fill="rgba(15,61,26,0.10)" />

      {/* éléments derrière la tête */}
      {hair === 'afro' && <circle cx="100" cy="60" r="37" fill={hairColor} />}
      {hair === 'bun' && <circle cx="100" cy="30" r="13" fill={hairColor} />}
      {outfit === 'hoodie' && <rect x="58" y="118" width="84" height="70" rx="20" fill="#0F3D1A" opacity="0.9" />}

      {/* buste */}
      <path d="M50 200 C50 142 70 114 100 114 C130 114 150 142 150 200 Z" fill={top} />
      {outfit === 'boubou' && (
        <g opacity="0.35" fill="none" stroke="#FFFFFF" strokeWidth="3">
          <path d="M60 150 Q100 162 140 150" />
          <path d="M56 170 Q100 182 144 170" />
          <path d="M54 190 Q100 200 146 190" />
        </g>
      )}

      {/* cou, oreilles, tête */}
      <rect x="91" y="90" width="18" height="28" rx="8" fill={skin} />
      <circle cx="73" cy="74" r="6" fill={skin} />
      <circle cx="127" cy="74" r="6" fill={skin} />
      <ellipse cx="100" cy="70" rx="27" ry="30" fill={skin} />

      {/* coiffures */}
      {hair === 'short' && <path d="M73 66 C70 40 90 34 102 36 C120 37 130 50 127 66 C121 55 111 50 100 50 C88 50 79 56 73 66 Z" fill={hairColor} />}
      {hair === 'bun' && <path d="M73 68 C70 42 88 38 100 38 C116 38 130 46 127 68 C120 54 110 49 100 49 C89 49 79 56 73 68 Z" fill={hairColor} />}
      {hair === 'wrap' && (
        <g>
          <path d="M70 64 C64 30 92 20 110 24 C132 28 138 50 130 66 C122 52 112 47 100 47 C87 47 77 53 70 64 Z" fill={accent} />
          <ellipse cx="126" cy="30" rx="13" ry="9" transform="rotate(-25 126 30)" fill={accent} />
          <g fill="#FFFFFF" opacity="0.55">
            <circle cx="88" cy="36" r="2.2" /><circle cx="102" cy="31" r="2.2" /><circle cx="116" cy="38" r="2.2" />
            <circle cx="94" cy="45" r="2.2" /><circle cx="110" cy="44" r="2.2" /><circle cx="80" cy="50" r="2.2" />
          </g>
        </g>
      )}
      {hair === 'cap' && (
        <g>
          <path d="M73 64 C72 50 80 44 90 42 L110 42 C120 44 128 50 127 64 Z" fill={hairColor} />
          <path d="M72 56 C72 30 128 30 128 56 Z" fill={accent} />
          <path d="M100 54 L146 56 Q150 61 143 63 L100 61 Z" fill={accent} />
          <circle cx="100" cy="33" r="3" fill="#FFFFFF" opacity="0.6" />
        </g>
      )}

      {/* visage */}
      <circle cx="91" cy="72" r="2.9" fill={INK} />
      <circle cx="109" cy="72" r="2.9" fill={INK} />
      <path d="M86 64 Q91 61 95 64 M105 64 Q109 61 114 64" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.7" />
      <circle cx="84" cy="82" r="4.5" fill="#F4521E" opacity="0.16" />
      <circle cx="116" cy="82" r="4.5" fill="#F4521E" opacity="0.16" />
      <path d="M92 84 Q100 91 108 84" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {glasses && (
        <g stroke={INK} strokeWidth="2" fill="none">
          <circle cx="91" cy="72" r="7.5" /><circle cx="109" cy="72" r="7.5" /><path d="M98.5 72 h3" />
        </g>
      )}

      {/* tenues */}
      {outfit === 'hoodie' && (
        <g>
          <path d="M82 116 Q100 134 118 116" stroke="rgba(0,0,0,0.18)" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M94 128 v16 M106 128 v16" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="64" y="120" width="10" height="56" rx="5" fill="#0F3D1A" />
          <rect x="126" y="120" width="10" height="56" rx="5" fill="#0F3D1A" />
        </g>
      )}
      {outfit === 'polo' && (
        <g>
          <path d="M86 115 L100 130 L114 115 L108 112 L100 120 L92 112 Z" fill="#FFFFFF" />
          <circle cx="100" cy="136" r="1.8" fill="#FFFFFF" /><circle cx="100" cy="144" r="1.8" fill="#FFFFFF" />
        </g>
      )}
      {outfit === 'suit' && (
        <g>
          <path d="M86 115 L100 150 L114 115 Z" fill="#FFFFFF" />
          <path d="M97 120 L103 120 L106 142 L100 150 L94 142 Z" fill={accent} />
          <path d="M84 116 L100 156 M116 116 L100 156" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
        </g>
      )}
      {outfit === 'boubou' && <path d="M88 116 Q100 132 112 116" stroke="rgba(0,0,0,0.2)" strokeWidth="4" fill="none" />}
      {outfit === 'tee' && <path d="M86 116 Q100 128 114 116" stroke="rgba(0,0,0,0.18)" strokeWidth="4" fill="none" />}

      {/* accessoires */}
      {prop === 'books' && (
        <g>
          <rect x="20" y="170" width="50" height="11" rx="2" fill="#1A5C2A" />
          <rect x="25" y="159" width="44" height="11" rx="2" fill={accent} />
          <rect x="18" y="148" width="48" height="11" rx="2" fill="#E9C46A" />
          <path d="M26 153 h30 M31 164 h28 M28 175 h34" stroke="rgba(255,255,255,0.6)" strokeWidth="1.6" />
        </g>
      )}
      {prop === 'laptop' && (
        <g>
          <rect x="64" y="148" width="72" height="44" rx="5" fill="#DDE7E0" />
          <circle cx="100" cy="170" r="5" fill="#1A5C2A" opacity="0.6" />
          <rect x="54" y="190" width="92" height="7" rx="3.5" fill="#B5C3B9" />
        </g>
      )}
      {prop === 'briefcase' && (
        <g>
          <path d="M152 150 v-6 a5 5 0 0 1 5 -5 h14 a5 5 0 0 1 5 5 v6" stroke="#5A341C" strokeWidth="4" fill="none" />
          <rect x="140" y="150" width="48" height="38" rx="6" fill="#7A4A2A" />
          <rect x="140" y="164" width="48" height="4" fill="rgba(0,0,0,0.2)" />
          <rect x="160" y="161" width="8" height="10" rx="2" fill="#E9C46A" />
        </g>
      )}
      {prop === 'badge' && (
        <g>
          <path d="M86 116 L100 150 L114 116" stroke="#1A5C2A" strokeWidth="3" fill="none" />
          <rect x="89" y="148" width="22" height="28" rx="4" fill="#FFFFFF" />
          <rect x="93" y="152" width="14" height="10" rx="2" fill="#1A5C2A" opacity="0.8" />
          <path d="M93 167 h14 M93 171 h9" stroke="#AAAAAA" strokeWidth="1.8" />
        </g>
      )}
      {prop === 'suitcase' && (
        <g>
          <path d="M33 126 v-8 a4 4 0 0 1 4 -4 h12 a4 4 0 0 1 4 4 v8" stroke="#5A341C" strokeWidth="4" fill="none" />
          <rect x="22" y="126" width="42" height="62" rx="8" fill={accent} />
          <path d="M34 132 v50 M52 132 v50" stroke="rgba(0,0,0,0.16)" strokeWidth="3" />
          <circle cx="44" cy="150" r="6" fill="#FFFFFF" opacity="0.85" />
          <rect x="30" y="164" width="14" height="8" rx="2" fill="#E9C46A" />
          <circle cx="31" cy="192" r="3.5" fill={INK} /><circle cx="55" cy="192" r="3.5" fill={INK} />
        </g>
      )}
    </svg>
  )
}

/* ── Contenu ── */

const PEOPLE: { title: string; text: string; tag?: string; bg: string; blob: string; character: CharacterProps }[] = [
  {
    title: 'Étudiants',
    tag: 'En priorité',
    text: 'Entre les cours et les révisions, loin de la cuisine familiale. Vos repas sont payés d’avance : vous mangez bien sans y penser chaque jour.',
    bg: 'bg-[#FDEEE7]', blob: '#F9D3C2',
    character: { skin: '#7B4A26', hair: 'afro', outfit: 'hoodie', top: '#F4521E', prop: 'books' },
  },
  {
    title: 'Stagiaires et internes',
    text: 'Nouvelle ville, journées chargées, petit budget. Un pass, et la question du midi est réglée pour des semaines.',
    bg: 'bg-primary-surface', blob: '#D3E8D9',
    character: { skin: '#8D5524', hair: 'bun', outfit: 'polo', top: '#2E7D40', prop: 'laptop', glasses: true },
  },
  {
    title: 'Salariés',
    text: 'La pause déjeuner sans le « on mange où ? ». Un restaurant différent selon l’envie, sans repayer à chaque fois.',
    bg: 'bg-[#EEF1F6]', blob: '#D9E0EC',
    character: { skin: '#5A3418', hair: 'short', outfit: 'suit', top: '#1F3A2A', prop: 'briefcase' },
  },
  {
    title: 'Fonctionnaires et administrations',
    text: 'Des repas prévus pour toute la durée du pass, au rythme de vos journées. Et bientôt, un Juna dédié aux équipes.',
    bg: 'bg-[#FBF3E2]', blob: '#F2DFB5',
    character: { skin: '#A0673A', hair: 'wrap', outfit: 'boubou', top: '#C9822B', accent: '#1A5C2A', prop: 'badge' },
  },
  {
    title: 'Visiteurs de passage',
    text: 'En déplacement, sans cuisine sous la main ? Plusieurs bonnes adresses de la ville réunies dans un seul pass.',
    bg: 'bg-[#E9F3F6]', blob: '#CDE4EB',
    character: { skin: '#6B3E1F', hair: 'cap', outfit: 'tee', top: '#2F7A93', accent: '#F4521E', prop: 'suitcase' },
  },
]

const CROWD: CharacterProps[] = [
  { skin: '#8D5524', hair: 'wrap', outfit: 'tee', top: '#F4521E', accent: '#E9C46A' },
  { skin: '#5A3418', hair: 'short', outfit: 'polo', top: '#2E7D40' },
  { skin: '#A0673A', hair: 'afro', outfit: 'tee', top: '#2F7A93' },
  { skin: '#7B4A26', hair: 'cap', outfit: 'tee', top: '#C9822B', accent: '#1A5C2A' },
]

export function AudienceSection() {
  return (
    <section aria-labelledby="audience-title" className="flex flex-col gap-10">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="mb-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Pour qui ?
        </p>
        <h2 id="audience-title" className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-text-primary">
          Pensé pour ceux qui ont mieux à faire{' '}
          <span className="text-primary">que chercher quoi manger.</span>
        </h2>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PEOPLE.map((person, i) => (
          <Reveal key={person.title} delay={(i % 3) * 90} className="h-full">
            <article className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-black/[0.04] bg-white shadow-[0_6px_24px_-14px_rgba(26,92,42,0.25)] transition hover:-translate-y-1 hover:shadow-[0_20px_44px_-20px_rgba(26,92,42,0.4)] motion-reduce:transition-none">
              <div className={`relative h-52 overflow-hidden ${person.bg}`}>
                <svg aria-hidden viewBox="0 0 200 200" className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-[42%] transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none">
                  <path d="M45 40 C80 5 150 15 170 60 C192 108 160 170 105 172 C50 174 10 140 18 95 C22 70 30 55 45 40 Z" fill={person.blob} />
                </svg>
                <Character {...person.character} className="absolute bottom-0 left-1/2 h-48 w-48 -translate-x-1/2 transition-transform duration-500 group-hover:-translate-y-1 motion-reduce:transition-none" />
                {person.tag && (
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#B8380F] shadow-sm">{person.tag}</span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-lg font-semibold text-text-primary">{person.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">{person.text}</p>
              </div>
            </article>
          </Reveal>
        ))}

        {/* Tout le monde */}
        <Reveal delay={180} className="h-full">
          <article className="relative flex h-full flex-col overflow-hidden rounded-[24px] p-6 text-white bg-[radial-gradient(120%_90%_at_0%_0%,#2E7D40_0%,#1A5C2A_45%,#0F3D1A_100%)]">
            <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.035)_0_2px,transparent_2px_10px)]" />
            <div aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.5),transparent_65%)]" />
            <div className="relative flex -space-x-4">
              {CROWD.map((c, i) => (
                <span key={i} className="flex h-16 w-16 items-end justify-center overflow-hidden rounded-full border-[3px] border-primary bg-primary-surface">
                  <Character {...c} className="h-16 w-16 translate-y-1" />
                </span>
              ))}
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-primary bg-accent text-lg font-bold">+</span>
            </div>
            <h3 className="relative mt-6 text-xl font-bold leading-snug">Et toute personne qui veut bien manger, sans se prendre la tête.</h3>
            <p className="relative mt-2 text-sm leading-relaxed text-white/75">
              Pas besoin d’entrer dans une case : si vous mangez dehors, le Juna est fait pour vous.
            </p>
            <Link href="/juna" className="group relative mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-primary transition hover:bg-primary-surface lg:mt-auto">
              Trouver mon Juna
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5" aria-hidden><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            </Link>
          </article>
        </Reveal>
      </div>
    </section>
  )
}
