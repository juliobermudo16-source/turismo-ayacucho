/**
 * Convierte filas a CSV (RFC 4180) con BOM UTF-8 para que Excel muestre tildes.
 * Neutraliza inyección de fórmulas (=, +, -, @) anteponiendo un apóstrofo.
 */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '﻿'
  const headers = Object.keys(rows[0])
  const escape = (value: unknown): string => {
    if (value === null || value === undefined) return ''
    let s = String(value)
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))]
  return '﻿' + lines.join('\r\n')
}
