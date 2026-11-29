import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { exampleFeature } from '../data/examples'
import { defaultConfig, type LintConfig, type RuleId } from '../engine/rules'
import type { Lang } from '../engine/types'

type Theme = 'light' | 'dark'

export interface StudioState {
  uiLang: Lang
  theme: Theme
  source: string
  config: LintConfig
  showIntro: boolean
  fileName: string | null

  setUiLang: (lang: Lang) => void
  toggleTheme: () => void
  setSource: (source: string) => void
  toggleRule: (id: RuleId) => void
  setMaxSteps: (n: number) => void
  resetConfig: () => void
  setShowIntro: (show: boolean) => void
  openFile: (name: string, source: string) => void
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
      config: defaultConfig,
      showIntro: true,
      fileName: null,

      setUiLang: (uiLang) => set({ uiLang }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setSource: (source) => set({ source }),
      toggleRule: (id) =>
        set((s) => ({
          config: {
            ...s.config,
            disabled: s.config.disabled.includes(id) ? s.config.disabled.filter((x) => x !== id) : [...s.config.disabled, id],
          },
        })),
      setMaxSteps: (maxSteps) => set((s) => ({ config: { ...s.config, maxSteps } })),
      resetConfig: () => set({ config: defaultConfig }),
      setShowIntro: (showIntro) => set({ showIntro }),
      openFile: (fileName, source) => set({ fileName, source }),
    }),
    { name: 'bdd-scenario-studio', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)
