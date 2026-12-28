import Link from 'next/link'

interface Props { title: string; message: string; returnTo: string }

export function AccountSignInPrompt({ title, message, returnTo }: Props) {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <div aria-hidden="true" className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary-surface text-primary">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" strokeLinecap="round" /></svg>
      </div>
      <h1 className="text-[22px] font-extrabold leading-tight text-text-primary">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">{message}</p>
      <Link href={`/auth/login?redirect=${encodeURIComponent(returnTo)}`} className="mt-7 inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Se connecter</Link>
    </div>
  )
}
