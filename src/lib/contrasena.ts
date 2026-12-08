/** Requisitos de la contraseña del panel. Los usa el formulario (en vivo) y la acción del servidor. */

export const LARGO_MINIMO = 12

export type Requisito = { texto: string; cumple: boolean }

export function requisitosContrasena(password: string): Requisito[] {
  return [
    { texto: `Al menos ${LARGO_MINIMO} caracteres`, cumple: password.length >= LARGO_MINIMO },
    { texto: 'Una letra mayúscula (A–Z)', cumple: /[A-ZÁÉÍÓÚÑ]/.test(password) },
    { texto: 'Una letra minúscula (a–z)', cumple: /[a-záéíóúñ]/.test(password) },
    { texto: 'Un número (0–9)', cumple: /[0-9]/.test(password) },
    { texto: 'Un símbolo, por ejemplo ! # $ % & * - _ .', cumple: /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(password) },
  ]
}

/** Primer requisito que falta (o la falta de coincidencia), o null si la contraseña es válida. */
export function errorContrasena(password: string, confirmacion: string): string | null {
  const falta = requisitosContrasena(password).find((r) => !r.cumple)
  if (falta) return `Falta: ${falta.texto.charAt(0).toLowerCase()}${falta.texto.slice(1)}.`
  if (password !== confirmacion) return 'Las dos contraseñas no coinciden.'
  return null
}
