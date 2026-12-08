'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { signOut } from '@/app/admin/login/actions'
import { Icono, type NombreIcono } from './Icono'

export type ItemMenu = { href: string; label: string; icono: NombreIcono }

function iniciales(nombre: string) {
  const partes = nombre.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?'
}

/** Barra lateral oscura del panel (diseño de Stitch). En el móvil se abre con el botón de menú. */
export function BarraLateral({ items, nombre, rol }: { items: ItemMenu[]; nombre: string; rol: string }) {
  const ruta = usePathname()
  const [abierta, setAbierta] = useState(false)
  const activo = (href: string) => (href === '/admin' ? ruta === '/admin' : ruta === href || ruta.startsWith(`${href}/`))

  return (
    <>
      {/* Barra superior del móvil */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-800 bg-ink px-4 py-3 text-white lg:hidden">
        <span className="flex items-center gap-2">
          <span className="text-lg font-bold tracking-tight">Turismo <span className="text-brand-500">Admin</span></span>
          <span className="rounded border border-stone-700 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-stone-400">Ayacucho</span>
        </span>
        <button
          type="button"
          onClick={() => setAbierta(true)}
          aria-label="Abrir menú"
          aria-expanded={abierta}
          aria-controls="barra-lateral"
          className="rounded-lg p-2 text-stone-300 hover:bg-white/10 hover:text-white"
        >
          <Icono nombre="menu" className="h-6 w-6" grosor={2} />
        </button>
      </div>

      {abierta && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setAbierta(false)} aria-hidden="true" />}

      <aside
        id="barra-lateral"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between border-r border-stone-800/80 bg-ink text-stone-300 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${abierta ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex items-center justify-between border-b border-stone-800/80 px-6 pb-5 pt-6">
            <Link href="/admin" className="block">
              <span className="block text-xl font-bold tracking-tight text-white">Turismo <span className="text-brand-500">Admin</span></span>
              <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-400">Ayacucho</span>
            </Link>
            <button type="button" onClick={() => setAbierta(false)} aria-label="Cerrar menú" className="rounded-md p-1.5 text-stone-400 hover:bg-white/10 hover:text-white lg:hidden">
              <Icono nombre="cerrar" className="h-5 w-5" grosor={2} />
            </button>
          </div>

          <div className="px-4 py-4">
            <div className="flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-900/90 p-3.5">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-500/40 bg-brand-500/20 text-sm font-bold text-brand-500">
                {iniciales(nombre)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{nombre}</span>
                <span className="mt-1 inline-block rounded border border-brand-500/30 bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-500">{rol}</span>
              </span>
            </div>
          </div>

          <nav aria-label="Panel" className="flex-1 space-y-1 px-3 py-2">
            {items.map((n) => {
              const actual = activo(n.href)
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setAbierta(false)}
                  aria-current={actual ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${actual ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/30' : 'text-stone-300 hover:bg-white/10 hover:text-white'}`}
                >
                  <Icono nombre={n.icono} className={`h-4 w-4 ${actual ? '' : 'text-stone-400'}`} grosor={2} />
                  <span>{n.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="space-y-1 border-t border-stone-800/80 px-3 py-4">
          <Link
            href="/admin/nueva-contrasena"
            className="flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icono nombre="llave" className="h-4 w-4" grosor={2} />
            <span>Cambiar contraseña</span>
          </Link>
          <form action={signOut}>
            <button className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left text-sm text-stone-400 transition-colors hover:bg-red-950/40 hover:text-red-300">
              <Icono nombre="salir" className="h-4 w-4" grosor={2} />
              <span>Cerrar sesión</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
