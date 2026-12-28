'use client'

import { create } from 'zustand'

// État d'interface partagé entre le header et les résultats de l'accueil.
// Aucun changement aux paramètres ni aux appels API de recherche.
export const useHomeSearchStore = create<{
  query: string
  setQuery: (query: string) => void
}>(set => ({ query: '', setQuery: query => set({ query }) }))
