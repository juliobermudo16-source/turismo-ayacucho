'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Respuesta } from '@/lib/asistente'

type Mensaje = { de: 'usuario'; texto: string } | { de: 'asistente'; respuesta: Respuesta }

const SUGERENCIAS = ['¿Qué visitar en 1 día?', 'Hoteles en el centro', '¿Cómo llego a Wari?', 'Próximos eventos']
const BIENVENIDA: Respuesta = {
  texto: '¡Hola! Soy tu guía virtual de Ayacucho. ¿En qué te ayudo a planear tu viaje?',
  tarjetas: [],
}

function IconoAlpaca({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M7 3c.6 0 1 .5 1 1v2.2c.6-.3 1.3-.5 2-.5h1V4c0-.6.4-1 1-1s1 .4 1 1v2.1c1.7.5 3 2 3 3.9v1h1.5c1.4 0 2.5 1.1 2.5 2.5V20c0 .6-.4 1-1 1h-1.5c-.6 0-1-.4-1-1v-3h-6v3c0 .6-.4 1-1 1H7.5c-.6 0-1-.4-1-1v-6.6C5.6 12.6 5 11.4 5 10V4c0-.5.5-1 1-1h1Zm1.5 6.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    </svg>
  )
}

export function AsistenteTuristico() {
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ de: 'asistente', respuesta: BIENVENIDA }])
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(false)
  const finRef = useRef<HTMLDivElement>(null)
  const entradaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes, cargando])

  useEffect(() => {
    if (!abierto) return
    entradaRef.current?.focus()
    const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto])

  async function preguntar(pregunta: string) {
    const q = pregunta.trim().slice(0, 200)
    if (!q || cargando) return
    setMensajes((m) => [...m, { de: 'usuario', texto: q }])
    setTexto('')
    setCargando(true)
    try {
      const res = await fetch(`/api/v1/asistente?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      const respuesta: Respuesta = res.ok ? data : { texto: data.error ?? 'No pude responder ahora.', tarjetas: [] }
      setMensajes((m) => [...m, { de: 'asistente', respuesta }])
    } catch {
      setMensajes((m) => [...m, { de: 'asistente', respuesta: { texto: 'No hay conexión. Intenta de nuevo.', tarjetas: [] } }])
    } finally {
      setCargando(false)
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    void preguntar(texto)
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {abierto && (
        <section
          role="dialog"
          aria-label="Asistente turístico de Ayacucho"
          className="flex h-[min(560px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-brand-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20"><IconoAlpaca className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-semibold">Asistente turístico de Ayacucho</p>
                <p className="text-xs text-white/80">Responde con datos del portal</p>
              </div>
            </div>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar asistente" className="rounded-full p-1 hover:bg-white/20">
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-crema/60 p-4" aria-live="polite">
            {mensajes.map((m, i) =>
              m.de === 'usuario' ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-500 px-3 py-2 text-sm text-white">{m.texto}</p>
              ) : (
                <div key={i} className="max-w-[92%] space-y-2">
                  <p className="w-fit rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm shadow-sm">{m.respuesta.texto}</p>
                  {m.respuesta.tarjetas.map((t) => (
                    <div key={t.href} className="rounded-xl border border-line bg-white p-3 text-sm shadow-sm">
                      <Link href={t.href} className="font-semibold text-ink hover:text-brand-600">{t.titulo}</Link>
                      {t.subtitulo && <p className="mt-0.5 text-xs text-muted">{t.subtitulo}</p>}
                      <div className="mt-2 flex gap-3 text-xs font-semibold">
                        <Link href={t.href} className="text-brand-600 hover:underline">Ver ficha</Link>
                        {t.mapa && <a href={t.mapa} target="_blank" rel="noopener noreferrer" className="text-andes-700 hover:underline">Cómo llegar ↗</a>}
                      </div>
                    </div>
                  ))}
                  {m.respuesta.enlace && (
                    <Link href={m.respuesta.enlace.href} className="inline-block text-xs font-semibold text-brand-600 hover:underline">{m.respuesta.enlace.texto} →</Link>
                  )}
                  {i === 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {SUGERENCIAS.map((s) => (
                        <button key={s} type="button" onClick={() => void preguntar(s)} className="rounded-full border border-brand-100 bg-white px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50">
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {cargando && <p className="w-fit rounded-2xl bg-white px-3 py-2 text-sm text-muted shadow-sm">Buscando…</p>}
            <div ref={finRef} />
          </div>

          <form onSubmit={enviar} className="border-t border-line bg-white p-3">
            <div className="flex gap-2">
              <label htmlFor="pregunta-asistente" className="sr-only">Escribe tu pregunta</label>
              <input
                ref={entradaRef}
                id="pregunta-asistente"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={200}
                placeholder="Escribe tu pregunta…"
                className="field flex-1"
                autoComplete="off"
              />
              <button type="submit" disabled={cargando || !texto.trim()} aria-label="Enviar pregunta" className="rounded-lg bg-brand-500 px-3 text-white hover:bg-brand-600 disabled:opacity-50">
                <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M3 20 21 12 3 4v6l12 2-12 2z" /></svg>
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted">Respuestas basadas en los datos publicados en el portal.</p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-label={abierto ? 'Cerrar asistente turístico' : 'Abrir asistente turístico'}
        className="flex items-center gap-2 rounded-full bg-brand-500 py-2 pl-4 pr-2 text-sm font-semibold text-white shadow-lg transition hover:bg-brand-600"
      >
        <span className="hidden sm:inline">¿Te ayudo a planear tu viaje?</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-600"><IconoAlpaca className="h-5 w-5" /></span>
      </button>
    </div>
  )
}
