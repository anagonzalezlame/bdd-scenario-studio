import type { Lang } from '../engine/types'

/** Starter feature shown on first load, in the interface language. */
export const exampleFeature: Record<Lang, string> = {
  es: `# language: es
Característica: Pago con tarjeta guardada
  Como cliente frecuente
  Quiero pagar con una tarjeta que ya registré
  Para terminar la compra más rápido

  Escenario: Pagar con la tarjeta predeterminada
    Dado que Ana tiene una tarjeta guardada como predeterminada
    Cuando paga un carrito de 1.200 pesos
    Entonces el pedido queda confirmado
    Y recibe el comprobante por correo
`,
  en: `Feature: Pay with a saved card
  As a returning customer
  I want to pay with a card I already registered
  So that I can finish checkout faster

  Scenario: Pay with the default card
    Given Ana has a card saved as her default
    When she pays for a cart of 1,200 pesos
    Then the order is confirmed
    And she receives the receipt by email
`,
}

/** A deliberately flawed feature for the "try it" button: it triggers several explained rules and quick fixes. */
export const practiceFeature: Record<Lang, string> = {
  es: `# language: es
Característica: Inicio de sesión

  Escenario: Ingresar al sistema
    Y que tengo un usuario registrado
    Cuando escribo "ana@mail.com" en el campo email
    Y hago clic en el botón Ingresar
    Entonces todo funciona correctamente
`,
  en: `Feature: Log in

  Scenario: Enter the system
    And I have a registered user
    When I type "ana@mail.com" into the email field
    And I click the Log in button
    Then everything works correctly
`,
}
