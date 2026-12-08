import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { BarraLateral, type ItemMenu } from '@/components/admin/BarraLateral'
import { can, getCurrentUser } from '@/lib/auth'
import { signOut } from '../login/actions'

export const metadata: Metadata = { title: 'Panel administrativo', robots: { index: false, follow: false } }

const NAV: (ItemMenu & { perm: string })[] = [
  { href: '/admin', label: 'Dashboard', perm: 'dashboard.view', icono: 'inicio' },
  { href: '/admin/atractivos', label: 'Atractivos', perm: 'attractions.view', icono: 'lugar' },
  { href: '/admin/prestadores', label: 'Prestadores', perm: 'providers.view', icono: 'edificio' },
  { href: '/admin/estadisticas', label: 'Estadísticas', perm: 'dashboard.view', icono: 'barras' },
  { href: '/admin/hospedaje', label: 'Hospedaje', perm: 'statistics.manage', icono: 'cama' },
  { href: '/admin/eventos', label: 'Eventos', perm: 'events.view', icono: 'calendario' },
  { href: '/admin/reportes', label: 'Reportes', perm: 'reports.view', icono: 'documento' },
  { href: '/admin/usuarios', label: 'Usuarios', perm: 'users.view', icono: 'usuarios' },
  { href: '/admin/auditoria', label: 'Auditoría', perm: 'audit.view', icono: 'escudo' },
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

  const items = NAV.filter((n) => can(user, n.perm)).map(({ href, label, icono }) => ({ href, label, icono }))
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:flex-row">
      <BarraLateral items={items} nombre={user.fullName || user.email} rol={user.role} />
      <main className="min-w-0 flex-1 bg-paper">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">{children}</div>
      </main>
    </div>
  )
}
