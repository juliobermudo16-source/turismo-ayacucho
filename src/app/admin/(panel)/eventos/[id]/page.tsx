import { notFound } from 'next/navigation'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deleteEvent, saveEvent } from '../actions'
import { EventForm } from '../EventForm'

export default async function EditEventPage({ params }: PageProps<'/admin/eventos/[id]'>) {
  const user = await requirePermission('events.update')
  const { id } = await params
  const supabase = await createClient()
  const { data: event } = await supabase.from('events').select('*').eq('id', id).is('deleted_at', null).maybeSingle()
  if (!event) notFound()
  return (
    <div className="max-w-4xl">
      <h1 className="mb-6 text-2xl font-bold">{event.title}</h1>
      <EventForm action={saveEvent.bind(null, id)} event={event} />
      {can(user, 'events.delete') && (
        <form action={deleteEvent.bind(null, id)} className="mt-10 border-t border-line pt-6">
          <button className="btn-danger">Eliminar evento</button>
        </form>
      )}
    </div>
  )
}
