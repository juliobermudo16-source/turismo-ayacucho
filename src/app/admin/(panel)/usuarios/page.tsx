import Link from 'next/link'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { changeRole } from './actions'
import { RoleForm } from './RoleForm'

// Qué puede hacer cada rol, en lenguaje sencillo (debe coincidir con la matriz de permisos de la BD)
const ROLE_HELP: Record<string, string> = {
  SUPER_ADMIN: 'Administra todo, incluidos los usuarios y sus roles.',
  DIRECTOR: 'Aprueba y publica, revisa la auditoría y los reportes.',
  TECNICO: 'Crea, edita y publica atractivos, prestadores y eventos.',
  EDITOR: 'Crea y edita atractivos y eventos, y sube fotos. No publica: lo que hace queda en borrador.',
  INSPECTOR: 'Solo consulta atractivos y prestadores.',
  PRESTADOR: 'Entra a su panel. Gestiona su propia ficha cuando se active esa función.',
  TURISTA: 'No tiene acceso al panel. Es el rol por defecto de toda cuenta nueva.',
}

export default async function UsersPage() {
  const me = await requirePermission('users.view')
  const supabase = await createClient()
  const [{ data: profiles }, { data: roles }, { data: rolePerms }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, role_code, created_at').order('created_at'),
    supabase.from('roles').select('code, name').order('name'),
    supabase.from('role_permissions').select('role_code, permission_code'),
  ])
  const canManage = can(me, 'users.manage')

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Usuarios</h1>
        {canManage && <Link href="/admin/usuarios/invitar" className="btn-primary">Invitar usuario</Link>}
      </div>
      <p className="mt-1 text-sm text-muted">
        Cada persona entra con su correo. Su rol decide lo que puede hacer en el panel.
      </p>

      <h2 className="mt-8 text-lg font-bold">Personas con acceso</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted">
            <tr><th className="p-3">Nombre</th><th className="p-3">Alta</th><th className="p-3">Rol</th></tr>
          </thead>
          <tbody>
            {(profiles ?? []).map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="p-3">{p.full_name}{p.id === me.id && <span className="ml-2 text-xs text-muted">(usted)</span>}</td>
                <td className="p-3 text-muted">{new Date(p.created_at).toLocaleDateString('es-PE')}</td>
                <td className="p-3">
                  <RoleForm action={changeRole.bind(null, p.id)} current={p.role_code} roles={roles ?? []} disabled={!canManage || p.id === me.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-lg font-bold">Qué puede hacer cada rol</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {(roles ?? []).map((r) => (
          <li key={r.code} className="rounded-xl border border-line bg-white p-4">
            <p className="font-semibold">{r.name}</p>
            <p className="mt-1 text-sm text-muted">{ROLE_HELP[r.code] ?? 'Sin descripción.'}</p>
          </li>
        ))}
      </ul>

      <details className="mt-10 rounded-xl border border-line bg-white p-4">
        <summary className="cursor-pointer font-semibold">Ver permisos detallados</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-100 uppercase text-muted">
              <tr><th className="p-2">Permiso</th>{(roles ?? []).map((r) => <th key={r.code} className="p-2 text-center">{r.code}</th>)}</tr>
            </thead>
            <tbody>
              {[...new Set((rolePerms ?? []).map((rp) => rp.permission_code))].sort().map((perm) => (
                <tr key={perm} className="border-t border-line">
                  <td className="p-2 font-mono">{perm}</td>
                  {(roles ?? []).map((r) => (
                    <td key={r.code} className="p-2 text-center">{rolePerms?.some((rp) => rp.role_code === r.code && rp.permission_code === perm) ? '✔' : ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
