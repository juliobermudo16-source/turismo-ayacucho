import { requirePermission } from '@/lib/auth'
import { saveEvent } from '../actions'
import { EventForm } from '../EventForm'

export default async function NewEventPage() {
  await requirePermission('events.create')
  return (
    <div className="max-w-4xl">
      <h1 className="mb-6 text-2xl font-bold">Nuevo evento</h1>
      <EventForm action={saveEvent.bind(null, null)} />
    </div>
  )
}
