# Estudio de Escenarios BDD

[![CI](https://github.com/anagonzalezlame/bdd-scenario-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/anagonzalezlame/bdd-scenario-studio/actions/workflows/ci.yml)
![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-black)

[English](README.md) · **Español**

Un **editor y revisor de Gherkin** bilingüe (español / inglés) para escribir mejores escenarios BDD. Lee tu `.feature` con el **parser oficial de Cucumber**, lo revisa con **26 reglas** tomadas de la documentación de Cucumber, los principios **BRIEF** y el syllabus de **ISTQB**, explica cada hallazgo, corrige por vos los que se pueden corregir sin riesgo y exporta el resultado a **.feature, Markdown, JSON y SARIF**.

Funciona por completo en el navegador: sin cuentas ni servidor, y tus escenarios no salen de tu computadora.

![Un escenario de inicio de sesión con cuatro hallazgos: empieza con «Y», dos acciones, un paso imperativo de interfaz y un resultado vago](docs/screenshots/findings.png)

## Qué hace

- **Gherkin de verdad, en cualquier idioma.** Usa [`@cucumber/gherkin`](https://github.com/cucumber/gherkin), el mismo parser que ejecuta Cucumber: si acá aparece un error de sintaxis, también va a fallar en tu pipeline. Respeta `# language:` y los 80 idiomas de Gherkin. Los errores de sintaxis indican la línea exacta y se explican en lenguaje claro, en lugar de la lista de tokens que devuelve el parser.
- **Hallazgos que enseñan.** Cada hallazgo tiene severidad, línea, una explicación breve y un enlace **Por qué** que abre la regla: por qué importa, un ejemplo de antes y después, y de dónde sale.
- **Correcciones seguras.** Formatea el documento entero, cambia un *Y* inicial por *Dado*, pasa los *Dado* repetidos a un *Antecedentes* o convierte escenarios casi iguales en un *Esquema del escenario*. Cada corrección está probada: deja Gherkin válido y elimina su propio hallazgo.
- **Un asistente guiado.** *Nuevo escenario* te pide el nombre, el contexto, la única acción y los resultados esperados. Te avisa mientras escribís e inserta un escenario bien armado, con las palabras clave del idioma del documento.
- **Las reglas de tu equipo.** Activá o desactivá reglas y ajustá el máximo de pasos. La configuración se guarda.
- **Integrado al toolkit.** Abre los `.feature` que exporta el [Laboratorio de Diseño de Pruebas](https://github.com/anagonzalezlame/test-design-lab): diseñás los casos allá y pulís la redacción acá.

| Reglas con su fundamento | Asistente (tema oscuro) |
| --- | --- |
| ![Panel de reglas con el porqué de una regla, un ejemplo de antes y después y su referencia](docs/screenshots/rules.png) | ![Asistente de nuevo escenario que avisa de un paso imperativo y un resultado vago](docs/screenshots/assistant-dark.png) |

## Reglas

Severidad: **error** (Cucumber no lo puede ejecutar o el archivo está roto), **aviso** (se ejecuta, pero el escenario es más difícil de leer, mantener o creer) y **sugerencia** (estilo y estructura).

| Grupo | Reglas |
| --- | --- |
| **Sintaxis** | Error de sintaxis |
| **Estructura** | Funcionalidad sin escenarios · Escenario sin pasos · Nombre de escenario repetido |
| **Pasos** | Empieza con Y / Pero · Contexto después de la acción · Más de una acción · Sin resultado esperado · Demasiados pasos (5 por defecto, configurable) |
| **Esquemas y ejemplos** | Esquema sin ejemplos · Parámetro sin columna · Columna sin usar · Esquema con un solo ejemplo · Escenarios casi iguales |
| **Antecedentes** | Acción en el Antecedente · Antecedente para un solo escenario · Contexto repetido |
| **Lenguaje** | Paso imperativo de interfaz · Detalle técnico (CSS, XPath, URL, SQL) · Resultado vago · Dos acciones en un paso · Mezcla de primera y tercera persona |
| **Formato** | Sangría · Espacios al final · Tabla sin alinear · Formato de etiquetas |

Las reglas de lenguaje usan listas de palabras en español e inglés. Las de estructura funcionan en cualquier idioma de Gherkin.

## Exportación

| Formato | Detalle |
| --- | --- |
| **.feature** | El documento tal como está en el editor, con las correcciones incluidas. |
| **Informe en Markdown** | Una tabla de hallazgos (línea, severidad, regla, mensaje) y la explicación de cada regla, lista para un pull request o una revisión. |
| **Informe en JSON** | Los mismos hallazgos como datos, para scripts y tableros. |
| **SARIF 2.1.0** | El formato que lee el code scanning de GitHub, para que los hallazgos aparezcan como anotaciones en un pull request. Los errores pasan a `error`, los avisos a `warning` y las sugerencias a `note`. |

## Cómo empezar

Requisitos: [Node.js](https://nodejs.org/) 20.19 o superior y npm.

```bash
git clone https://github.com/anagonzalezlame/bdd-scenario-studio.git
cd bdd-scenario-studio
npm install
npm run dev
```

Después abrí <http://localhost:5173>. La primera vez aparece una guía corta y un ejemplo con errores para practicar. Para generar una versión estática que puedas publicar en cualquier hosting:

```bash
npm run build     # resultado en dist/
npm run preview   # sirve el build en local
```

## Calidad y rigor

Un revisor que se equivoca enseña mal, así que el motor se prueba con más exigencia que la interfaz:

| Capa | Herramientas | Qué cubre |
| --- | --- | --- |
| Estática | TypeScript (strict), oxlint | Tipos y reglas de lint, cero advertencias |
| Basada en propiedades | Vitest + [fast-check](https://fast-check.dev) | Con cientos de documentos generados: formatear dos veces da lo mismo que una; formatear nunca cambia lo que ejecuta Cucumber (los pickles compilados son idénticos); el resultado formateado no tiene hallazgos de formato; cada corrección deja Gherkin válido y elimina su hallazgo |
| Unitaria | Vitest | Cada regla tiene ejemplos donde salta y donde no debe saltar; el parser y los idiomas; los mensajes de error en lenguaje claro; el asistente; cada formato de exportación |
| Integración | Testing Library | La app muestra el editor con un ejemplo válido, informa los errores de sintaxis con su posición y cambia el idioma de la interfaz |
| De punta a punta | Playwright | Errores de sintaxis mientras escribís, explicaciones y correcciones, reglas desactivadas, persistencia al recargar, la guía y el ejemplo de práctica, el asistente, abrir un `.feature` del Laboratorio y las cuatro descargas |
| Accesibilidad | axe-core | Revisada en tema claro y oscuro, en móvil y con los paneles abiertos: sin violaciones |

Cada push y cada pull request ejecutan lint, pruebas unitarias, build y pruebas de punta a punta en GitHub Actions.

```bash
npm run lint
npm test                          # propiedades, unitarias e integración
npx playwright install chromium   # solo la primera vez
npm run e2e                       # de punta a punta (compila y sirve la app)
npm run screenshots               # regenera las capturas del README (primero serví la app; definí BASE_URL)
```

## Referencias

- Cucumber, [Gherkin reference](https://cucumber.io/docs/gherkin/reference/)
- Cucumber, [Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/)
- S. Rose y G. Nagy, [*Formulation: Document examples with Given/When/Then*](https://leanpub.com/bddbooks-formulation) (BDD Books), para los principios BRIEF
- [ISTQB Certified Tester Foundation Level v4.0](https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/), sección 4.5 (desarrollo guiado por pruebas de aceptación)

Las explicaciones de las reglas están redactadas con mis propias palabras. Para el texto original, consultá las fuentes.

## Tecnologías

Vite · React 19 · TypeScript · CodeMirror 6 · @cucumber/gherkin · Tailwind CSS v4 · Zustand · Lucide · Vitest · fast-check · Testing Library · Playwright

```
src/
├── engine/        parser, reglas, revisor, formateador, correcciones y exportación (sin UI) + pruebas
├── components/
│   ├── editor/    editor CodeMirror, resaltado de Gherkin por idioma, marcas en el margen
│   ├── findings/  panel de hallazgos
│   ├── rules/     panel de reglas
│   ├── assistant/ asistente de nuevo escenario
│   └── layout/    encabezado, barra de archivo, guía
├── i18n/          textos de la interfaz (es, en)
├── data/          ejemplos
└── store/         estado con Zustand y persistencia
```

## Parte de un toolkit de QA

1. [Asistente de Planes de Prueba](https://github.com/anagonzalezlame/test-plan-wizard): planificá las pruebas.
2. [Laboratorio de Diseño de Pruebas](https://github.com/anagonzalezlame/test-design-lab): diseñá los casos y exportalos en Gherkin.
3. **Estudio de Escenarios BDD**: revisá y pulí los escenarios.

## Sobre la autora

Soy **Ana González Lamé**, Senior QA Analyst de Uruguay (ISTQB CTFL), con más de diez años en tecnología. Trabajo en estrategia de pruebas, testing exploratorio y funcional, escenarios BDD en Gherkin y pruebas de API.

🟢 **Disponible para roles de QA remotos.** Hablemos: [LinkedIn](https://www.linkedin.com/in/anagonzalezlame/) · [anagonzalez.uy](https://www.anagonzalez.uy) · [CV interactivo](https://www.anagonzalez.cv)

## Licencia

[MIT](LICENSE) © 2026 Ana González Lamé
