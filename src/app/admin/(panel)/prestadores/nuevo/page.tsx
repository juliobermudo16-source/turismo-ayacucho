import { requirePermission } from '@/lib/auth'
import { saveProvider } from '../actions'
import { ProviderForm } from '../ProviderForms'

export default async function NewProviderPage() {
  await requirePermission('providers.create')
  return (
    <div className="max-w-4xl">
      <h1 className="mb-2 text-2xl font-bold">Registrar prestador</h1>
      <p className="mb-6 text-sm text-muted">Todo prestador nuevo inicia en estado <strong>Registrado</strong>.</p>
      <ProviderForm action={saveProvider.bind(null, null)} />
    </div>
  )
}
