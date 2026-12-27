// Un rafraîchissement manuel lent et un retour d'onglet plus rapide peuvent
// répondre dans le désordre : seule la réponse de la requête la plus
// récente a le droit d'écrire l'état. `next()` marque le départ d'une
// nouvelle requête ; `isCurrent(version)` dit si cette requête est toujours
// la plus récente au moment où sa réponse arrive.
export function createRequestGuard() {
  let version = 0
  return {
    // Démarre une nouvelle requête à superposer aux précédentes.
    next: () => ++version,
    // Lit la version courante sans la faire avancer - utile pour une suite
    // qui partage volontairement la requête en cours (ex. pagination :
    // "charger plus" ne doit pas s'auto-invalider, seul un reset le fait).
    version: () => version,
    isCurrent: (v: number) => v === version,
  }
}
