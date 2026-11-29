import { ui } from '../i18n/ui'
import { useStudio } from '../store/studioStore'

export const useT = () => ui[useStudio((s) => s.uiLang)]
