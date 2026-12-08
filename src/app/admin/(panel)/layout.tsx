import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { can, getCurrentUser } from '@/lib/auth'
import { signOut } from '../login/actions'

export const metadata: Metadata = { title: 'Panel administrativo', robots: { index: false, follow: false } }

const NAV = [
  { href: '/admin', label: 'Dashboard', perm: 'dashboard.view' },
  { href: '/admin/atractivos', label: 'Atractivos', perm: 'attractions.view' },
  { href: '/admin/prestadores', label: 'Prestadores', perm: 'providers.view' },
  { href: '/admin/estadisticas', label: 'Estadísticas', perm: 'dashboard.view' },
  { href: '/admin/hospedaje', label: 'Hospedaje', perm: 'statistics.manage' },
  { href: '/admin/eventos', label: 'Eventos', perm: 'events.view' },
  { href: '/admin/reportes', label: 'Reportes', perm: 'reports.view' },
  { href: '/admin/usuarios', label: 'Usuarios', perm: 'users.view' },
  { href: '/admin/auditoria', label: 'Auditoría', perm: 'audit.view' },
]

export default async function PanelLayout({ children }: LayoutProps<'/admin'>) {
  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')

  if (!can(user, 'dashboard.view')) {
    return (
      <main className="mx-auto max-w-lg flex-1 px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Sin acceso al panel</h1>
        <p className="mt-2 text-muted">Tu cuenta ({user.email}) tiene el rol {user.role}. Un administrador debe asignarte un rol interno.</p>
        <form action={signOut} className="mt-6"><button className="btn-secondary">Cerrar sesión</button></form>
      </main>
    )
  }

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-line bg-ink text-stone-200 md:w-60 md:border-b-0 md:border-r">
        <div className="px-5 py-4">
          <Link href="/" className="font-bold text-white">Turismo <span className="text-brand-500">Admin</span></Link>
          <p className="mt-2 truncate text-xs text-stone-400">{user.fullName || user.email}</p>
          <p className="text-xs font-semibold text-brand-500">{user.role}</p>
        </div>
        <nav aria-label="Panel" className="flex flex-wrap gap-1 px-3 pb-3 md:flex-col">
          {NAV.filter((n) => can(user, n.perm)).map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm hover:bg-white/10">{n.label}</Link>
          ))}
          <Link href="/admin/nueva-contrasena" className="rounded-md px-3 py-2 text-sm text-stone-400 hover:bg-white/10">Cambiar contraseña</Link>
          <form action={signOut}>
            <button className="w-full rounded-md px-3 py-2 text-left text-sm text-stone-400 hover:bg-white/10">Cerrar sesión</button>
          </form>
        </nav>
      </aside>
      <main className="flex-1 bg-paper p-4 md:p-8">{children}</main>
    </div>
  )
}
