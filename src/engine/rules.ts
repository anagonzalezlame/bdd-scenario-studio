import { humanizeParseError } from './humanize'
import type { Lang } from './types'

export type Severity = 'error' | 'warning' | 'info'
export type Category = 'syntax' | 'structure' | 'steps' | 'outline' | 'background' | 'language' | 'format'
export type Data = Record<string, string | number>

export const RULE_IDS = [
  'syntax-error',
  'empty-feature',
  'empty-scenario',
  'duplicate-scenario-name',
  'starts-with-conjunction',
  'given-after-action',
  'multiple-actions',
  'missing-outcome',
  'too-many-steps',
  'outline-without-examples',
  'unknown-placeholder',
  'unused-example-column',
  'single-example-row',
  'background-with-action',
  'background-single-scenario',
  'common-givens',
  'near-duplicate-scenarios',
  'imperative-ui-step',
  'technical-detail',
  'vague-outcome',
  'compound-step',
  'person-mix',
  'format-indentation',
  'format-trailing-space',
  'format-table',
  'format-tags',
] as const

export type RuleId = (typeof RULE_IDS)[number]

export interface Ref {
  label: string
  url: string
}

export interface RuleMeta {
  id: RuleId
  severity: Severity
  category: Category
  title: Record<Lang, string>
  message: Record<Lang, (d: Data) => string>
  rationale: Record<Lang, string>
  bad: Record<Lang, string>
  good: Record<Lang, string>
  refs: Ref[]
  /** Threshold the user can tune, if any. */
  threshold?: { key: 'maxSteps'; label: Record<Lang, string>; min: number; max: number }
}

const REF = {
  gherkin: { label: 'Cucumber · Gherkin Reference', url: 'https://cucumber.io/docs/gherkin/reference/' },
  better: { label: 'Cucumber · Writing better Gherkin', url: 'https://cucumber.io/docs/bdd/better-gherkin/' },
  brief: { label: 'Nagy & Rose · The BDD Books: Formulation (BRIEF)', url: 'https://leanpub.com/bddbooks-formulation' },
  istqb: { label: 'ISTQB CTFL v4.0 · 4.5.3 ATDD', url: 'https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/' },
} satisfies Record<string, Ref>

const same = (s: string): Record<Lang, string> => ({ es: s, en: s })

export const RULES: Record<RuleId, RuleMeta> = {
  'syntax-error': {
    id: 'syntax-error',
    severity: 'error',
    category: 'syntax',
    title: { es: 'Error de sintaxis', en: 'Syntax error' },
    message: {
      es: (d) => humanizeParseError(String(d.message), 'es', Number(d.line)),
      en: (d) => humanizeParseError(String(d.message), 'en', Number(d.line)),
    },
    rationale: {
      es: 'El parser oficial de Cucumber no puede leer el archivo. Mientras haya errores de sintaxis, ningún escenario se ejecuta y el resto de las reglas no se evalúan.',
      en: 'The official Cucumber parser cannot read the file. While there are syntax errors no scenario runs, and the other rules are not evaluated.',
    },
    bad: {
      es: 'Escenario: Pagar\n  Dado un carrito\n  esto no es un paso',
      en: 'Scenario: Pay\n  Given a cart\n  this is not a step',
    },
    good: {
      es: 'Escenario: Pagar\n  Dado un carrito\n  Cuando la persona paga',
      en: 'Scenario: Pay\n  Given a cart\n  When the customer pays',
    },
    refs: [REF.gherkin],
  },
  'empty-feature': {
    id: 'empty-feature',
    severity: 'warning',
    category: 'structure',
    title: { es: 'Funcionalidad sin escenarios', en: 'Feature without scenarios' },
    message: { es: () => 'La funcionalidad no tiene escenarios.', en: () => 'The feature has no scenarios.' },
    rationale: {
      es: 'Una funcionalidad sin escenarios no documenta ningún comportamiento ni ejecuta ninguna prueba.',
      en: 'A feature without scenarios documents no behaviour and runs no tests.',
    },
    bad: { es: 'Característica: Pago', en: 'Feature: Payment' },
    good: {
      es: 'Característica: Pago\n  Escenario: Pagar con tarjeta guardada\n    ...',
      en: 'Feature: Payment\n  Scenario: Pay with a saved card\n    ...',
    },
    refs: [REF.gherkin],
  },
  'empty-scenario': {
    id: 'empty-scenario',
    severity: 'warning',
    category: 'structure',
    title: { es: 'Escenario sin pasos', en: 'Scenario without steps' },
    message: { es: (d) => `«${d.name}» no tiene pasos.`, en: (d) => `“${d.name}” has no steps.` },
    rationale: {
      es: 'Cucumber da por aprobado un escenario sin pasos, lo que crea una falsa sensación de cobertura.',
      en: 'Cucumber reports a scenario without steps as passed, which gives a false sense of coverage.',
    },
    bad: { es: 'Escenario: Pagar con tarjeta', en: 'Scenario: Pay by card' },
    good: {
      es: 'Escenario: Pagar con tarjeta\n  Dado ...\n  Cuando ...\n  Entonces ...',
      en: 'Scenario: Pay by card\n  Given ...\n  When ...\n  Then ...',
    },
    refs: [REF.gherkin],
  },
  'duplicate-scenario-name': {
    id: 'duplicate-scenario-name',
    severity: 'warning',
    category: 'structure',
    title: { es: 'Nombre de escenario repetido', en: 'Duplicate scenario name' },
    message: {
      es: (d) => `Ya hay un escenario llamado «${d.name}» en la línea ${d.first}.`,
      en: (d) => `A scenario named “${d.name}” already exists on line ${d.first}.`,
    },
    rationale: {
      es: 'Los reportes identifican los escenarios por su nombre. Con nombres repetidos no se sabe cuál falló, y suele indicar un escenario copiado que no se terminó de adaptar.',
      en: 'Reports identify scenarios by name. With duplicates you cannot tell which one failed, and it often means a copied scenario that was never fully adapted.',
    },
    bad: { es: 'Escenario: Pagar\n...\nEscenario: Pagar', en: 'Scenario: Pay\n...\nScenario: Pay' },
    good: {
      es: 'Escenario: Pagar con tarjeta guardada\n...\nEscenario: Pagar con una tarjeta nueva',
      en: 'Scenario: Pay with a saved card\n...\nScenario: Pay with a new card',
    },
    refs: [REF.better],
  },
  'starts-with-conjunction': {
    id: 'starts-with-conjunction',
    severity: 'warning',
    category: 'steps',
    title: { es: 'Empieza con Y / Pero', en: 'Starts with And / But' },
    message: {
      es: (d) => `El primer paso empieza con «${d.keyword}», que no tiene un paso anterior al cual sumarse.`,
      en: (d) => `The first step starts with “${d.keyword}”, which has no previous step to continue.`,
    },
    rationale: {
      es: '«Y» y «Pero» continúan el paso anterior. Como primer paso no se sabe si es contexto, acción o resultado.',
      en: '“And” and “But” continue the previous step. As the first step, it is unclear whether it is context, action or outcome.',
    },
    bad: { es: 'Escenario: Pagar\n  Y un carrito con productos', en: 'Scenario: Pay\n  And a cart with items' },
    good: { es: 'Escenario: Pagar\n  Dado un carrito con productos', en: 'Scenario: Pay\n  Given a cart with items' },
    refs: [REF.gherkin],
  },
  'given-after-action': {
    id: 'given-after-action',
    severity: 'warning',
    category: 'steps',
    title: { es: 'Contexto después de la acción', en: 'Context after the action' },
    message: {
      es: () => 'Este paso de contexto (Dado) aparece después de una acción o un resultado.',
      en: () => 'This context step (Given) comes after an action or an outcome.',
    },
    rationale: {
      es: 'Un escenario sigue la secuencia contexto → acción → resultado. Volver a «Dado» después de «Cuando» o «Entonces» suele significar que hay dos comportamientos mezclados en un mismo escenario.',
      en: 'A scenario follows context → action → outcome. Going back to “Given” after “When” or “Then” usually means two behaviours are mixed in one scenario.',
    },
    bad: {
      es: 'Cuando la persona paga\nEntonces el pedido se confirma\nDado que el pedido se envía',
      en: 'When the customer pays\nThen the order is confirmed\nGiven the order is shipped',
    },
    good: {
      es: 'Escenario: Confirmar el pago\n  ...\nEscenario: Enviar un pedido confirmado\n  Dado un pedido confirmado\n  ...',
      en: 'Scenario: Confirm payment\n  ...\nScenario: Ship a confirmed order\n  Given a confirmed order\n  ...',
    },
    refs: [REF.better, REF.istqb],
  },
  'multiple-actions': {
    id: 'multiple-actions',
    severity: 'warning',
    category: 'steps',
    title: { es: 'Más de una acción', en: 'More than one action' },
    message: {
      es: (d) => `El escenario tiene ${d.count} pasos de acción. Lo recomendable es uno.`,
      en: (d) => `The scenario has ${d.count} action steps. One is recommended.`,
    },
    rationale: {
      es: 'Cada escenario debería describir un solo comportamiento, disparado por una sola acción. Varias acciones suelen indicar un guion de prueba paso a paso o varios comportamientos juntos.',
      en: 'Each scenario should describe one behaviour, triggered by one action. Several actions usually mean a step-by-step test script or several behaviours together.',
    },
    bad: {
      es: 'Cuando agrega un producto\nY aplica un cupón\nY paga',
      en: 'When they add an item\nAnd apply a coupon\nAnd pay',
    },
    good: {
      es: 'Dado un carrito con un cupón aplicado\nCuando paga\nEntonces se cobra el total con descuento',
      en: 'Given a cart with a coupon applied\nWhen they pay\nThen the discounted total is charged',
    },
    refs: [REF.better, REF.brief],
  },
  'missing-outcome': {
    id: 'missing-outcome',
    severity: 'warning',
    category: 'steps',
    title: { es: 'Sin resultado esperado', en: 'No expected outcome' },
    message: { es: () => 'El escenario no tiene ningún paso «Entonces».', en: () => 'The scenario has no “Then” step.' },
    rationale: {
      es: 'Sin «Entonces» el escenario no verifica nada: puede ejecutarse completo sin comprobar ningún resultado.',
      en: 'Without “Then” the scenario verifies nothing: it can run to the end without checking any result.',
    },
    bad: { es: 'Dado un carrito\nCuando paga', en: 'Given a cart\nWhen they pay' },
    good: { es: 'Dado un carrito\nCuando paga\nEntonces el pedido queda confirmado', en: 'Given a cart\nWhen they pay\nThen the order is confirmed' },
    refs: [REF.gherkin, REF.istqb],
  },
  'too-many-steps': {
    id: 'too-many-steps',
    severity: 'info',
    category: 'steps',
    title: { es: 'Demasiados pasos', en: 'Too many steps' },
    message: {
      es: (d) => `El escenario tiene ${d.count} pasos (máximo configurado: ${d.max}).`,
      en: (d) => `The scenario has ${d.count} steps (configured maximum: ${d.max}).`,
    },
    rationale: {
      es: 'El principio BRIEF propone escenarios de cinco pasos o menos. Los escenarios largos suelen incluir detalles que no son esenciales para el comportamiento que ilustran.',
      en: 'The BRIEF principle suggests scenarios of five steps or fewer. Long scenarios usually carry details that are not essential to the behaviour they illustrate.',
    },
    bad: { es: '(9 pasos con datos de registro, login y navegación)', en: '(9 steps with sign-up data, login and navigation)' },
    good: { es: 'Dado una clienta registrada con una tarjeta guardada\nCuando paga\nEntonces ...', en: 'Given a registered customer with a saved card\nWhen she pays\nThen ...' },
    refs: [REF.brief],
    threshold: { key: 'maxSteps', label: { es: 'Máximo de pasos', en: 'Maximum steps' }, min: 3, max: 15 },
  },
  'outline-without-examples': {
    id: 'outline-without-examples',
    severity: 'error',
    category: 'outline',
    title: { es: 'Esquema sin ejemplos', en: 'Outline without examples' },
    message: { es: () => 'El esquema del escenario no tiene tabla de ejemplos.', en: () => 'The scenario outline has no examples table.' },
    rationale: {
      es: 'Un esquema se ejecuta una vez por fila de «Ejemplos». Sin ejemplos no se ejecuta ninguna vez.',
      en: 'An outline runs once per “Examples” row. Without examples it never runs.',
    },
    bad: { es: 'Esquema del escenario: Descuento\n  Dado un carrito de <monto>', en: 'Scenario Outline: Discount\n  Given a cart of <amount>' },
    good: {
      es: 'Esquema del escenario: Descuento\n  Dado un carrito de <monto>\n  Ejemplos:\n    | monto |\n    | 100   |',
      en: 'Scenario Outline: Discount\n  Given a cart of <amount>\n  Examples:\n    | amount |\n    | 100    |',
    },
    refs: [REF.gherkin],
  },
  'unknown-placeholder': {
    id: 'unknown-placeholder',
    severity: 'error',
    category: 'outline',
    title: { es: 'Parámetro sin columna', en: 'Placeholder without column' },
    message: {
      es: (d) => `<${d.name}> no coincide con ninguna columna de los ejemplos.`,
      en: (d) => `<${d.name}> does not match any column in the examples.`,
    },
    rationale: {
      es: 'Cucumber reemplaza cada <parámetro> por el valor de la columna con el mismo nombre. Si la columna no existe, el texto literal «<parámetro>» llega al paso y no se prueba lo que se quería.',
      en: 'Cucumber replaces each <placeholder> with the value of the column of the same name. If the column does not exist, the literal “<placeholder>” reaches the step and the intended value is never tested.',
    },
    bad: { es: 'Dado un carrito de <monto>\nEjemplos:\n  | importe |', en: 'Given a cart of <amount>\nExamples:\n  | total |' },
    good: { es: 'Dado un carrito de <monto>\nEjemplos:\n  | monto |', en: 'Given a cart of <amount>\nExamples:\n  | amount |' },
    refs: [REF.gherkin],
  },
  'unused-example-column': {
    id: 'unused-example-column',
    severity: 'warning',
    category: 'outline',
    title: { es: 'Columna sin usar', en: 'Unused column' },
    message: {
      es: (d) => `La columna «${d.name}» no se usa en ningún paso.`,
      en: (d) => `Column “${d.name}” is not used in any step.`,
    },
    rationale: {
      es: 'Una columna que ningún paso usa hace creer que ese dato influye en el resultado. Suele ser un resto de una versión anterior del escenario.',
      en: 'A column no step uses suggests that value affects the outcome. It is usually left over from an earlier version of the scenario.',
    },
    bad: { es: '| monto | moneda |  (y ningún paso usa <moneda>)', en: '| amount | currency |  (and no step uses <currency>)' },
    good: { es: '| monto |', en: '| amount |' },
    refs: [REF.gherkin],
  },
  'single-example-row': {
    id: 'single-example-row',
    severity: 'info',
    category: 'outline',
    title: { es: 'Esquema con un solo ejemplo', en: 'Outline with a single example' },
    message: {
      es: () => 'El esquema tiene una sola fila de ejemplos: un escenario simple se lee mejor.',
      en: () => 'The outline has a single example row: a plain scenario reads better.',
    },
    rationale: {
      es: 'Los esquemas sirven para mostrar cómo cambia el resultado según los datos. Con un solo ejemplo agregan una indirección sin aportar variación.',
      en: 'Outlines show how the outcome changes with the data. With one example they add indirection without showing any variation.',
    },
    bad: { es: 'Esquema del escenario: ...\n  Ejemplos:\n    | monto |\n    | 100   |', en: 'Scenario Outline: ...\n  Examples:\n    | amount |\n    | 100    |' },
    good: { es: 'Escenario: ...\n  Dado un carrito de 100 pesos', en: 'Scenario: ...\n  Given a cart of 100 pesos' },
    refs: [REF.better],
  },
  'background-with-action': {
    id: 'background-with-action',
    severity: 'warning',
    category: 'background',
    title: { es: 'Acción en el Antecedente', en: 'Action in the Background' },
    message: {
      es: () => 'El antecedente tiene un paso de acción o de resultado.',
      en: () => 'The background has an action or outcome step.',
    },
    rationale: {
      es: 'El antecedente prepara el contexto común. Las acciones y los resultados pertenecen a cada escenario, para que se vea qué se prueba en cada uno.',
      en: 'The background sets up shared context. Actions and outcomes belong in each scenario, so it is clear what each one tests.',
    },
    bad: { es: 'Antecedentes:\n  Dado un usuario\n  Cuando inicia sesión', en: 'Background:\n  Given a user\n  When they log in' },
    good: { es: 'Antecedentes:\n  Dado un usuario con la sesión iniciada', en: 'Background:\n  Given a logged-in user' },
    refs: [REF.gherkin, REF.better],
  },
  'background-single-scenario': {
    id: 'background-single-scenario',
    severity: 'info',
    category: 'background',
    title: { es: 'Antecedente para un solo escenario', en: 'Background for a single scenario' },
    message: {
      es: () => 'El antecedente aplica a un solo escenario: sus pasos pueden ir directamente en él.',
      en: () => 'The background applies to a single scenario: its steps can go directly into it.',
    },
    rationale: {
      es: 'El antecedente evita repetir contexto entre varios escenarios. Con uno solo, separa el contexto de su escenario sin ningún beneficio.',
      en: 'A background avoids repeating context across scenarios. With only one, it separates the context from its scenario for no benefit.',
    },
    bad: { es: 'Antecedentes:\n  Dado ...\nEscenario: (el único)', en: 'Background:\n  Given ...\nScenario: (the only one)' },
    good: { es: 'Escenario: ...\n  Dado ...', en: 'Scenario: ...\n  Given ...' },
    refs: [REF.gherkin],
  },
  'common-givens': {
    id: 'common-givens',
    severity: 'info',
    category: 'background',
    title: { es: 'Contexto repetido', en: 'Repeated context' },
    message: {
      es: (d) => `Los ${d.scenarios} escenarios empiezan con los mismos ${d.steps} paso(s) de contexto: pueden ir a un Antecedente.`,
      en: (d) => `All ${d.scenarios} scenarios start with the same ${d.steps} context step(s): they can move to a Background.`,
    },
    rationale: {
      es: 'Repetir el mismo contexto en cada escenario los alarga y obliga a mantener la misma frase en varios lugares.',
      en: 'Repeating the same context in every scenario makes them longer and means maintaining the same sentence in several places.',
    },
    bad: { es: 'Escenario: A\n  Dado un usuario registrado\n  ...\nEscenario: B\n  Dado un usuario registrado\n  ...', en: 'Scenario: A\n  Given a registered user\n  ...\nScenario: B\n  Given a registered user\n  ...' },
    good: { es: 'Antecedentes:\n  Dado un usuario registrado\nEscenario: A\n  ...\nEscenario: B\n  ...', en: 'Background:\n  Given a registered user\nScenario: A\n  ...\nScenario: B\n  ...' },
    refs: [REF.gherkin],
  },
  'near-duplicate-scenarios': {
    id: 'near-duplicate-scenarios',
    severity: 'info',
    category: 'outline',
    title: { es: 'Escenarios casi iguales', en: 'Near-duplicate scenarios' },
    message: {
      es: (d) => `${d.count} escenarios solo cambian en sus valores: pueden ser un Esquema del escenario.`,
      en: (d) => `${d.count} scenarios differ only in their values: they can be one Scenario Outline.`,
    },
    rationale: {
      es: 'Cuando varios escenarios tienen los mismos pasos con distintos datos, un esquema con una tabla de ejemplos muestra la variación en un solo lugar.',
      en: 'When several scenarios share the same steps with different data, an outline with an examples table shows the variation in one place.',
    },
    bad: { es: 'Escenario: 100\n  Dado un carrito de 100\n...\nEscenario: 500\n  Dado un carrito de 500', en: 'Scenario: 100\n  Given a cart of 100\n...\nScenario: 500\n  Given a cart of 500' },
    good: { es: 'Esquema del escenario: <escenario>\n  Dado un carrito de <valor1>\n  Ejemplos:\n    | escenario | valor1 |', en: 'Scenario Outline: <scenario>\n  Given a cart of <value1>\n  Examples:\n    | scenario | value1 |' },
    refs: [REF.gherkin, REF.better],
  },
  'imperative-ui-step': {
    id: 'imperative-ui-step',
    severity: 'warning',
    category: 'language',
    title: { es: 'Paso imperativo de interfaz', en: 'Imperative UI step' },
    message: {
      es: (d) => `«${d.match}» describe la interfaz, no el comportamiento.`,
      en: (d) => `“${d.match}” describes the user interface, not the behaviour.`,
    },
    rationale: {
      es: 'Los pasos declarativos dicen qué hace la persona, no en qué botón hace clic. Así el escenario lo entiende negocio y no se rompe cuando cambia la pantalla.',
      en: 'Declarative steps say what the person does, not which button they click. The scenario stays readable for the business and survives UI changes.',
    },
    bad: { es: 'Cuando escribe "ana@mail.com" en el campo email\nY hace clic en el botón Ingresar', en: 'When I type "ana@mail.com" into the email field\nAnd I click the Log in button' },
    good: { es: 'Cuando Ana inicia sesión', en: 'When Ana logs in' },
    refs: [REF.better, REF.brief],
  },
  'technical-detail': {
    id: 'technical-detail',
    severity: 'warning',
    category: 'language',
    title: { es: 'Detalle técnico', en: 'Technical detail' },
    message: {
      es: (d) => `«${d.match}» es un detalle de implementación (${d.kind}).`,
      en: (d) => `“${d.match}” is an implementation detail (${d.kind}).`,
    },
    rationale: {
      es: 'Selectores, URLs y consultas SQL pertenecen al código de los pasos. En el escenario lo ocultan para quien no programa y lo atan a la implementación.',
      en: 'Selectors, URLs and SQL belong in the step definitions. In the scenario they hide the behaviour from non-programmers and tie it to the implementation.',
    },
    bad: { es: 'Entonces el elemento #order-status muestra "Pagado"', en: 'Then the element #order-status shows "Paid"' },
    good: { es: 'Entonces el pedido figura como pagado', en: 'Then the order is shown as paid' },
    refs: [REF.better, REF.brief],
  },
  'vague-outcome': {
    id: 'vague-outcome',
    severity: 'warning',
    category: 'language',
    title: { es: 'Resultado vago', en: 'Vague outcome' },
    message: {
      es: (d) => `«${d.match}» no dice qué se espera ver.`,
      en: (d) => `“${d.match}” does not say what is expected.`,
    },
    rationale: {
      es: 'Un resultado verificable nombra el estado o el dato observable. «Funciona correctamente» no permite decidir si la prueba pasó.',
      en: 'A verifiable outcome names the observable state or value. “Works correctly” does not let anyone decide whether the test passed.',
    },
    bad: { es: 'Entonces el pago funciona correctamente', en: 'Then the payment works correctly' },
    good: { es: 'Entonces el pedido queda confirmado\nY se cobran 1.200 pesos', en: 'Then the order is confirmed\nAnd 1,200 pesos are charged' },
    refs: [REF.brief, REF.istqb],
  },
  'compound-step': {
    id: 'compound-step',
    severity: 'warning',
    category: 'language',
    title: { es: 'Dos acciones en un paso', en: 'Two actions in one step' },
    message: {
      es: (d) => `«${d.match}» encadena dos acciones en un mismo paso.`,
      en: (d) => `“${d.match}” chains two actions in one step.`,
    },
    rationale: {
      es: 'Un paso con dos acciones es más difícil de reutilizar y, si falla, no se sabe cuál de las dos falló.',
      en: 'A step with two actions is harder to reuse, and when it fails you cannot tell which action failed.',
    },
    bad: { es: 'Cuando agrega el producto y luego paga', en: 'When they add the item and then pay' },
    good: { es: 'Dado un carrito con el producto\nCuando paga', en: 'Given a cart with the item\nWhen they pay' },
    refs: [REF.better],
  },
  'person-mix': {
    id: 'person-mix',
    severity: 'info',
    category: 'language',
    title: { es: 'Mezcla de primera y tercera persona', en: 'First and third person mixed' },
    message: {
      es: () => 'Este paso cambia de persona gramatical respecto de los anteriores.',
      en: () => 'This step switches grammatical person compared with the earlier ones.',
    },
    rationale: {
      es: 'Usar siempre la misma persona hace que se entienda quién actúa. La tercera persona con un nombre concreto (Ana, una clienta) suele leerse mejor que «yo».',
      en: 'Keeping one grammatical person makes it clear who acts. Third person with a concrete name (Ana, a customer) usually reads better than “I”.',
    },
    bad: { es: 'Dado que tengo una tarjeta\nCuando la usuaria paga', en: 'Given I have a card\nWhen the user pays' },
    good: { es: 'Dado que Ana tiene una tarjeta\nCuando Ana paga', en: 'Given Ana has a card\nWhen Ana pays' },
    refs: [REF.better],
  },
  'format-indentation': {
    id: 'format-indentation',
    severity: 'info',
    category: 'format',
    title: { es: 'Sangría', en: 'Indentation' },
    message: {
      es: (d) => `Sangría de ${d.actual} espacios, se esperaban ${d.expected}.`,
      en: (d) => `Indented ${d.actual} spaces, expected ${d.expected}.`,
    },
    rationale: {
      es: 'Una sangría consistente de dos espacios por nivel muestra la estructura de un vistazo. No cambia lo que ejecuta Cucumber.',
      en: 'Consistent two-space indentation per level shows the structure at a glance. It does not change what Cucumber runs.',
    },
    bad: same('Feature: F\nScenario: S\n      Given x'),
    good: same('Feature: F\n  Scenario: S\n    Given x'),
    refs: [REF.gherkin],
  },
  'format-trailing-space': {
    id: 'format-trailing-space',
    severity: 'info',
    category: 'format',
    title: { es: 'Espacios al final', en: 'Trailing spaces' },
    message: { es: () => 'La línea termina con espacios.', en: () => 'The line ends with spaces.' },
    rationale: {
      es: 'Los espacios al final no se ven pero generan diferencias en el control de versiones.',
      en: 'Trailing spaces are invisible but show up as changes in version control.',
    },
    bad: same('Given x␠␠'),
    good: same('Given x'),
    refs: [REF.gherkin],
  },
  'format-table': {
    id: 'format-table',
    severity: 'info',
    category: 'format',
    title: { es: 'Tabla sin alinear', en: 'Unaligned table' },
    message: { es: () => 'Las columnas de la tabla no están alineadas.', en: () => 'The table columns are not aligned.' },
    rationale: {
      es: 'Las tablas alineadas se leen como tablas. Alinear no cambia los valores de las celdas.',
      en: 'Aligned tables read as tables. Aligning does not change the cell values.',
    },
    bad: same('|monto|total|\n|100|90|'),
    good: same('| monto | total |\n| 100   | 90    |'),
    refs: [REF.gherkin],
  },
  'format-tags': {
    id: 'format-tags',
    severity: 'info',
    category: 'format',
    title: { es: 'Formato de etiquetas', en: 'Tag formatting' },
    message: { es: () => 'Las etiquetas tienen espacios de más.', en: () => 'The tags have extra spaces.' },
    rationale: {
      es: 'Un solo espacio entre etiquetas facilita buscarlas y compararlas.',
      en: 'A single space between tags makes them easier to search and compare.',
    },
    bad: same('@smoke     @pagos'),
    good: same('@smoke @pagos'),
    refs: [REF.gherkin],
  },
}

export interface LintConfig {
  disabled: RuleId[]
  maxSteps: number
}

export const defaultConfig: LintConfig = { disabled: [], maxSteps: 5 }
