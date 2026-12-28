// Intention persistée en sessionStorage pour reprendre une action en cours
// (achat d'un pass, commande d'un plat) après un rechargement de page ou une
// réponse réseau perdue. Portée par son `ownerId` : un rechargement garde sa
// reprise, mais une intention appartenant à un autre compte est ignorée
// plutôt que reprise par erreur (poste partagé, changement de session...).
export interface OwnedIntent {
  ownerId: string
}

export function readOwnedIntent<T extends OwnedIntent>(key: string, accountId: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as T
    return parsed.ownerId === accountId ? parsed : null
  } catch { return null }
}

export function writeOwnedIntent<T extends OwnedIntent>(key: string, intent: T): void {
  tryWriteOwnedIntent(key, intent)
}

// Les paiements doivent confirmer la persistance avant tout appel réseau.
export function tryWriteOwnedIntent<T extends OwnedIntent>(key: string, intent: T): boolean {
  if (typeof window === 'undefined') return false
  try {
    const encoded = JSON.stringify(intent)
    window.sessionStorage.setItem(key, encoded)
    return window.sessionStorage.getItem(key) === encoded
  } catch { return false }
}

export function clearOwnedIntent(key: string): void {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.removeItem(key) } catch { /* ignore */ }
}
