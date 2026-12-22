import Image from 'next/image'

// Carte décorative illustrant le concept du pass Le Juna - exemple, pas un
// pass réel. Mêmes codes visuels que la carte affichée sur discover.junaeats.com.
export function JunaPassIllustration() {
  return (
    <div className="relative flex justify-center" aria-hidden="true">
      <div className="absolute w-64 h-64 rounded-full bg-primary-surface -z-10" />
      <div className="absolute w-80 h-80 rounded-full border border-border -z-10" />

      <div className="relative w-[280px] rounded-[22px] p-5 text-white overflow-hidden shadow-lg bg-[radial-gradient(120%_90%_at_0%_0%,#2E7D40_0%,#1A5C2A_45%,#0F3D1A_100%)]">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.035)_0_2px,transparent_2px_10px)]" />
        <div className="absolute w-44 h-44 rounded-full -right-14 -top-16 bg-[radial-gradient(circle,rgba(244,82,30,0.55),transparent_65%)]" />

        <div className="relative flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 overflow-hidden">
            <Image src="/juna-logo.png" alt="" width={26} height={26} className="object-contain" />
          </span>
          <span className="text-[11px] font-bold tracking-[0.12em] text-primary-surface">PASS LE JUNA</span>
          <span className="ml-auto w-8 h-6 rounded-md bg-gradient-to-br from-[#F7C9A9] to-[#E99B6B]" />
        </div>

        <div className="relative flex items-end gap-3 mt-6">
          <span className="text-7xl font-extrabold leading-none tracking-tight">6</span>
          <span className="text-sm leading-tight text-[#D9ECD6] pb-1.5">plats à choisir<br />parmi 30</span>
        </div>

        <div className="relative flex items-center gap-1.5 mt-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className={`w-5 h-2 rounded-full ${i < 2 ? 'bg-white/25' : 'bg-white'}`} />
          ))}
          <span className="ml-auto text-xs font-semibold text-[#D9ECD6]">4 restants</span>
        </div>

        <div className="relative grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-dashed border-white/30">
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Valable</span>
            <span className="text-sm font-semibold">30 jours</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Restaurants</span>
            <div className="flex">
              {['A', 'M', 'R'].map((letter) => (
                <span key={letter} className="w-5 h-5 -mr-1.5 rounded-full border-2 border-primary bg-primary-surface text-primary text-[10px] font-bold flex items-center justify-center">
                  {letter}
                </span>
              ))}
              <span className="w-5 h-5 rounded-full border-2 border-primary bg-accent text-white text-[10px] font-bold flex items-center justify-center">+</span>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] uppercase tracking-wide text-[#A9CCA6]">Payé une fois</span>
            <span className="text-sm font-semibold">6 000 F</span>
          </div>
        </div>
      </div>
    </div>
  )
}
