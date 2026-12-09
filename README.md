# BDD Scenario Studio

[![CI](https://github.com/anagonzalezlame/bdd-scenario-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/anagonzalezlame/bdd-scenario-studio/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-black)

**English** · [Español](README.es.md)

A bilingual (Spanish / English) **Gherkin editor and linter** for writing better BDD scenarios. It parses your `.feature` with the **official Cucumber parser**, checks it against **26 rules** drawn from the Cucumber documentation, the **BRIEF** principles and the **ISTQB** syllabus, explains every finding, fixes the safe ones for you, and exports the result to **.feature, Markdown, JSON and SARIF**.

It runs entirely in the browser: no account, no backend, and your scenarios never leave your machine.

![A login scenario with four findings: starts with "And", two actions, an imperative UI step and a vague outcome](docs/screenshots/findings.png)

## What it does

- **Real Gherkin, every dialect.** Parsing uses [`@cucumber/gherkin`](https://github.com/cucumber/gherkin), the same parser Cucumber runs, so a syntax error here is a syntax error in your pipeline. It honours `# language:` and all 80 of Gherkin's languages; syntax errors come with the exact line and a plain-language message instead of the parser's raw token list.
- **Findings that teach.** Each finding has a severity, a line, a short explanation and a **Why** link that opens the rule: why it matters, a before/after example and its source.
- **Safe quick fixes.** Format the whole document, turn a leading *And* into *Given*, move shared *Given* steps into a *Background*, or turn near-duplicate scenarios into a *Scenario Outline*. Every fix is tested to leave valid Gherkin and remove its own finding.
- **A guided assistant.** *New scenario* asks for the name, the context, the single action and the expected outcomes, coaches you while you type, and inserts a well-formed scenario with the right keywords for the document's language.
- **Your team's rules.** Switch rules on or off and set the step limit; the settings are remembered.
- **Works with the toolkit.** Opens the `.feature` files that [Test Design Lab](https://github.com/anagonzalezlame/test-design-lab) exports, so you can design the cases there and polish the wording here.

| Rules with their rationale | Assistant (dark theme) |
| --- | --- |
| ![Rules drawer showing why a rule matters, a before/after example and its reference](docs/screenshots/rules.png) | ![New scenario assistant warning about an imperative step and a vague outcome](docs/screenshots/assistant-dark.png) |

## Rules

Severity: **error** (Cucumber cannot run it or the file is broken), **warning** (it runs, but the scenario is harder to read, maintain or trust), **suggestion** (style and structure).

| Group | Rules |
| --- | --- |
| **Syntax** | Syntax error |
| **Structure** | Feature without scenarios · Scenario without steps · Duplicate scenario name |
| **Steps** | Starts with And / But · Context after the action · More than one action · No expected outcome · Too many steps (default 5, configurable) |
| **Outlines and examples** | Outline without examples · Placeholder without column · Unused column · Outline with a single example · Near-duplicate scenarios |
| **Background** | Action in the Background · Background for a single scenario · Repeated context |
| **Language** | Imperative UI step · Technical detail (CSS, XPath, URLs, SQL) · Vague outcome · Two actions in one step · First and third person mixed |
| **Format** | Indentation · Trailing spaces · Unaligned table · Tag formatting |

The language rules use Spanish and English word lists; the structural rules work in any Gherkin language.

## Export

| Format | Details |
| --- | --- |
| **.feature** | The document as it is in the editor, fixes included. |
| **Markdown report** | A table of findings (line, severity, rule, message) plus each rule's explanation, ready for a pull request or a review. |
| **JSON report** | The same findings as data, for scripts and dashboards. |
| **SARIF 2.1.0** | The format GitHub code scanning reads, so findings can show up as annotations on a pull request. Errors map to `error`, warnings to `warning` and suggestions to `note`. |

## Getting started

Requirements: [Node.js](https://nodejs.org/) 20.19 or later and npm.

```bash
git clone https://github.com/anagonzalezlame/bdd-scenario-studio.git
cd bdd-scenario-studio
npm install
npm run dev
```

Then open <http://localhost:5173>. The first visit shows a short guide and a practice example with mistakes. To build a static version for any static host:

```bash
npm run build     # output in dist/
npm run preview   # serve the build locally
```

## Quality and rigour

A linter that is wrong teaches the wrong thing, so the engine is tested harder than the UI:

| Layer | Tooling | What it covers |
| --- | --- | --- |
| Static | TypeScript (strict), oxlint | Types and lint rules, zero warnings |
| Property-based | Vitest + [fast-check](https://fast-check.dev) | On hundreds of generated documents: formatting is idempotent; formatting never changes what Cucumber runs (the compiled pickles are identical); formatted output has no formatting findings; every quick fix yields valid Gherkin and removes its finding |
| Unit | Vitest | Each rule has fixtures where it fires and where it must not; parser wrapper and dialects; plain-language errors; the assistant; every export format |
| Integration | Testing Library | The app renders the editor with a valid example, reports syntax errors with their position, and switches the interface language |
| End-to-end | Playwright | Syntax errors while typing, explanations and quick fixes, switching rules off, persistence after reload, the guide and practice example, the assistant, opening a Test Design Lab `.feature`, and all four downloads |
| Accessibility | axe-core | Checked in light and dark themes, on mobile and with the drawers open: no violations |

Every push and pull request runs lint, unit, build and end-to-end tests on GitHub Actions.

```bash
npm run lint
npm test                          # property-based, unit and integration
npx playwright install chromium   # first time only
npm run e2e                       # end-to-end (builds and serves the app)
npm run screenshots               # regenerate README screenshots (serve the app first; set BASE_URL)
```

## References

- Cucumber, [Gherkin reference](https://cucumber.io/docs/gherkin/reference/)
- Cucumber, [Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/)
- S. Rose and G. Nagy, [*Formulation: Document examples with Given/When/Then*](https://leanpub.com/bddbooks-formulation) (BDD Books), for the BRIEF principles
- [ISTQB Certified Tester Foundation Level v4.0](https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/), section 4.5 (acceptance test-driven development)

The rule explanations in the app are written in my own words; see the sources for the original text.

## Tech stack

Vite · React 19 · TypeScript · CodeMirror 6 · @cucumber/gherkin · Tailwind CSS v4 · Zustand · Lucide · Vitest · fast-check · Testing Library · Playwright

```
src/
├── engine/        parser wrapper, rules, linter, formatter, quick fixes, exports (no UI code) + tests
├── components/
│   ├── editor/    CodeMirror editor, Gherkin highlighting per dialect, lint gutter
│   ├── findings/  findings panel
│   ├── rules/     rules drawer
│   ├── assistant/ new scenario assistant
│   └── layout/    header, file toolbar, guide
├── i18n/          UI text (es, en)
├── data/          examples
└── store/         Zustand store with persistence
```

## Part of a QA toolkit

1. [Test Plan Wizard](https://github.com/anagonzalezlame/test-plan-wizard): plan the testing.
2. [Test Design Lab](https://github.com/anagonzalezlame/test-design-lab): design the test cases and export them as Gherkin.
3. **BDD Scenario Studio**: review and polish the scenarios.

## About the author

I'm **Ana González Lamé**, a Senior QA Analyst from Uruguay (ISTQB CTFL) with over a decade in tech. I work on test strategy, exploratory and functional testing, BDD scenarios in Gherkin and API testing.

🟢 **Open to remote QA roles.** Let's talk: [LinkedIn](https://www.linkedin.com/in/anagonzalezlame/) · [anagonzalez.uy](https://www.anagonzalez.uy) · [Interactive CV](https://www.anagonzalez.cv)

## License

[MIT](LICENSE) © 2026 Ana González Lamé
