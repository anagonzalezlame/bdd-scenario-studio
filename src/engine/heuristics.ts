/**
 * Word lists for the language rules. They are heuristics: each rule explains why it fired and can be
 * switched off. Lists cover Spanish and English, the two dialects the studio is written for.
 */

export interface Hit {
  match: string
  kind?: string
}

const first = (text: string, patterns: RegExp[]): string | null => {
  for (const p of patterns) {
    const m = text.match(p)
    if (m) return m[0].trim()
  }
  return null
}

const UI_PATTERNS: RegExp[] = [
  // English: interaction verbs and widgets
  /\b(clicks?|clicked|clicking|taps?|tapped|double-clicks?|hovers?( over)?)\b( on)?( the)?[^,.;]*/i,
  /\b(types?|typed|enters?|entered|fills? in|filled in)\b[^,.;]*\b(into|in) the\b[^,.;]*\b(field|box|input)\b/i,
  /\b(selects?|selected|chooses?|chose)\b[^,.;]*\bfrom the\b[^,.;]*\b(dropdown|list|menu|combo)\b/i,
  /\b(scrolls?|scrolled)\b( down| up)?/i,
  /\b(navigates?|navigated|goes|go) to the\b[^,.;]*\b(page|screen|url)\b/i,
  /\b(presses|pressed|press) (the )?[^,.;]*\b(button|key|enter)\b/i,
  /\b(checks?|ticks?) the\b[^,.;]*\bcheckbox\b/i,
  // Spanish
  /\b(hace|hago|hacen) (clic|click|doble clic)\b[^,.;]*/i,
  /\b(cliquea|clickea|presiona|pulsa|toca|aprieta)\b( el| la| en)?[^,.;]*\b(bot[oó]n|enlace|link|tecla|icono)\b/i,
  /\b(escribe|escribo|ingresa|ingreso|completa|completo)\b[^,.;]*\ben el campo\b[^,.;]*/i,
  /\b(selecciona|selecciono|elige|elijo)\b[^,.;]*\b(del|de la|en el|en la) (lista\b|desplegable\b|combo\b|men[uú])/i,
  /\b(se desplaza|desplaza|scrollea|baja hasta)\b/i,
  /\b(navega|navego|entra|entro|va|voy) a la (p[aá]gina|pantalla|url)\b[^,.;]*/i,
  /\b(marca|marco|tilda|tildo) la casilla\b[^,.;]*/i,
]

export const imperativeUi = (text: string): Hit | null => {
  const m = first(text, UI_PATTERNS)
  return m ? { match: m } : null
}

const TECH: { kind: string; re: RegExp }[] = [
  { kind: 'URL', re: /\bhttps?:\/\/\S+|\bwww\.\S+/i },
  { kind: 'XPath', re: /\/\/[a-z*][\w-]*(\[[^\]]*\])?/i },
  { kind: 'SQL', re: /\b(select\s+[\w*,\s]+\s+from\s+\w+|insert\s+into\s+\w+|update\s+\w+\s+set\b|delete\s+from\s+\w+)/i },
  { kind: 'API', re: /\b(GET|POST|PUT|PATCH|DELETE)\s+\/[\w/{}:-]*/ },
  { kind: 'CSS', re: /(?<![\w"'])#[a-z][\w-]*|\[data-[\w-]+(=[^\]]*)?\]|(?<![\w"'])\.[a-z][\w-]*-[\w-]+/i },
  { kind: 'HTML', re: /<\/?(div|span|input|button|form|select|table|td|tr|li|ul)\b[^>]*>/i },
]

export const technicalDetail = (text: string): Hit | null => {
  for (const t of TECH) {
    const m = text.match(t.re)
    if (m) return { match: m[0], kind: t.kind }
  }
  return null
}

const VAGUE: RegExp[] = [
  /\b(works?|working)( (fine|correctly|properly|as expected|ok))?\b/i,
  /\b(correctly|properly|successfully|as expected|as intended)\b/i,
  /\b(is|are) (ok|okay|fine|correct|right|valid)\s*$/i,
  /\b(no|without) (errors?|problems?|issues?)\b/i,
  /\b(funciona|funcionan|anda|andan)( bien| correctamente| como se espera)?\b/i,
  /\b(correctamente|exitosamente|con [eé]xito|como se espera|como corresponde|de forma correcta|sin (errores|problemas))\b/i,
  /\b(est[aá]|est[aá]n) bien\s*$/i,
  /\b(es|son) (correct[oa]s?|v[aá]lid[oa]s?)\s*$/i,
]

export const vagueOutcome = (text: string): Hit | null => {
  const m = first(text, VAGUE)
  return m ? { match: m } : null
}

const COMPOUND: RegExp[] = [/\band then\b.*/i, /,\s*then\b.*/i, /\by (luego|despu[eé]s|entonces)\b.*/i, /,\s*(luego|despu[eé]s)\b.*/i]

export const compoundStep = (text: string): Hit | null => {
  const m = first(text, COMPOUND)
  return m ? { match: text.trim() } : null
}

export type Person = 'first' | 'third' | null

/** Grammatical person of a step, when it can be told with confidence. */
export function personOf(text: string): Person {
  const t = text.replace(/^que\s+/i, '').trim()
  if (/\b(I|I'm|I've|I'd)\b/.test(t) || /\b(my|me|mine)\b/i.test(t)) return 'first'
  if (/^(yo)\b/i.test(t) || /\b(mi|mis|me)\b/i.test(t)) return 'first'
  if (/^(tengo|estoy|soy|ingreso|hago|voy|quiero|pago|compro|agrego|veo|recibo|inicio)\b/i.test(t)) return 'first'
  if (/^(the|a|an) (user|customer|client|admin|administrator|visitor|buyer|shopper)\b/i.test(t)) return 'third'
  if (/^(he|she|they)\b/i.test(t)) return 'third'
  if (/^(el|la|un|una) (usuari[oa]|cliente|clienta|administrador[a]?|visitante|compradora?|persona)\b/i.test(t)) return 'third'
  if (/^(él|ella|ellos|ellas)\b/i.test(t)) return 'third'
  return null
}
