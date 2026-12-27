import { createRequestGuard } from './request-guard'

// Pagination "charger plus" : la page à demander vient toujours de ce
// module, jamais d'une valeur capturée dans la fermeture de l'appelant - un
// `useCallback` dont les deps n'incluent pas la page continuerait sinon à
// redemander la même page indéfiniment (bug reproduit : 1, puis 1, au lieu
// de 1, puis 2). Un reset pendant qu'une page est en vol invalide cette
// réponse : elle ne doit jamais s'appliquer après qu'un nouveau filtre a
// été choisi entre-temps.
export function createPaginatedLoader() {
  let page = 1
  const guard = createRequestGuard()

  return {
    get page() { return page },
    // Démarre une requête : sur un reset, repart de la page 1 et ouvre un
    // nouveau scope ; sinon, reprend la page et le scope courants.
    begin(reset: boolean): { page: number; scope: number } {
      if (reset) { page = 1; guard.next() }
      return { page, scope: guard.version() }
    },
    // Vrai seulement si aucun reset n'a eu lieu depuis ce `begin()`.
    isCurrent(scope: number): boolean {
      return guard.isCurrent(scope)
    },
    // À appeler uniquement après une réponse encore valide (isCurrent) :
    // avance la pagination à partir de la page qui vient d'être chargée.
    advance(fromPage: number): void {
      page = fromPage + 1
    },
  }
}
