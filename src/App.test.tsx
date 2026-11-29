import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { exampleFeature } from './data/examples'
import { useStudio } from './store/studioStore'

beforeEach(() => {
  localStorage.clear()
  useStudio.setState({ uiLang: 'es', theme: 'light', source: exampleFeature.es })
})

describe('App shell', () => {
  it('renders the editor and reports valid syntax for the example', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Estudio de Escenarios BDD' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Editor de Gherkin' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Sintaxis válida · 1 escenario')
  })

  it('reports syntax errors with their position', () => {
    // Free text right under the feature line is a valid description, so the stray line goes after a step.
    useStudio.setState({ source: 'Característica: x\n  Escenario: y\n    Dado algo\n  esto no es Gherkin\n' })
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('1 error de sintaxis · Línea 4')
  })

  it('switches the interface language', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('radio', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1, name: 'BDD Scenario Studio' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })
})
