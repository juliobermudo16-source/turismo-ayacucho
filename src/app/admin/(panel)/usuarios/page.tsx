import Link from 'next/link'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { changeRole } from './actions'
import { RoleForm } from './RoleForm'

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
        <h1 className="text-2xl font-bold">Usuarios y roles</h1>
        {canManage && <Link href="/admin/usuarios/invitar" className="btn-primary">Invitar usuario</Link>}
      </div>
      <p className="mt-1 text-sm text-muted">
        Cada persona entra con su correo y su rol define lo que puede hacer (RBAC).
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted"><tr><th className="p-3">Nombre</th><th className="p-3">Alta</th><th className="p-3">Rol</th></tr></thead>
          <tbody>
            {(profiles ?? []).map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="p-3">{p.full_name}{p.id === me.id && <span className="ml-2 text-xs text-muted">(usted)</span>}</td>
                <td className="p-3 text-muted">{new Date(p.created_at).toLocaleDateString('es-PE')}</td>
                <td className="p-3"><RoleForm action={changeRole.bind(null, p.id)} current={p.role_code} roles={roles ?? []} disabled={!canManage || p.id === me.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-lg font-bold">Matriz de permisos por rol</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white">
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
    </div>
  )
}
