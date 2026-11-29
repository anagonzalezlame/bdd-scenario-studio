import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { exampleFeature } from '../data/examples'
import type { Lang } from '../engine/types'

type Theme = 'light' | 'dark'

export interface StudioState {
  uiLang: Lang
  theme: Theme
  source: string

  setUiLang: (lang: Lang) => void
  toggleTheme: () => void
  setSource: (source: string) => void
}

const initialLang = (): Lang =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'es'

const initialTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

export const useStudio = create<StudioState>()(
  persist(
    (set) => ({
      uiLang: initialLang(),
      theme: initialTheme(),
      source: exampleFeature[initialLang()],

      setUiLang: (uiLang) => set({ uiLang }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setSource: (source) => set({ source }),
    }),
    { name: 'bdd-scenario-studio', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)
