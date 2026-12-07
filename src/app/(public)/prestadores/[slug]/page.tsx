import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AttractionCard } from '@/components/AttractionCard'
import { JsonLd } from '@/components/JsonLd'
import Map from '@/components/map/Map'
import { MapLinks } from '@/components/MapLinks'
import { PROVIDER_TYPES } from '@/lib/domain'
import { fotoDemoLocal } from '@/lib/demo-fotos'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { imagenesPrestadores, TIPOS_HOSPEDAJE } from '@/lib/imagenes-ia'
import { createPublicClient } from '@/lib/supabase/server'
import { getProvider, listAttractions, listProviders, providerLayer } from '@/lib/public-data'
import { descripcionLibre, leerRegistro, resumenRegistro, textoTenedores } from '@/lib/registro'
import { EMERGENCIAS } from '@/lib/viaje'

export const revalidate = 300

export async function generateStaticParams() {
  const { data } = await createPublicClient().from('providers').select('slug').eq('status', 'ACTIVO').is('deleted_at', null)
  return (data ?? []).map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<'/prestadores/[slug]'>): Promise<Metadata> {
  const p = await getProvider((await params).slug)
  if (!p) return {}
  return { title: titulo(p.trade_name), description: p.description ?? undefined, alternates: { canonical: `/prestadores/${p.slug}` } }
}

const SCHEMA_TYPE: Record<string, string> = { HOTEL: 'Hotel', HOSTAL: 'Hostel', ALOJAMIENTO: 'LodgingBusiness', RESTAURANTE: 'Restaurant', AGENCIA: 'TravelAgency', MERCADO: 'LocalBusiness' }
/** Distritos que forman la ciudad de Huamanga. */
const CIUDAD_HUAMANGA = ['AYACUCHO', 'ANDRES AVELINO CACERES DORREGARAY', 'JESUS NAZARENO', 'SAN JUAN BAUTISTA', 'CARMEN ALTO']

const titulo = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : s)
const normalizar = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()
/** Grupo para sugerir establecimientos parecidos. */
const grupoDe = (type: string) => (TIPOS_HOSPEDAJE.includes(type) ? 'hospedaje' : type === 'RESTAURANTE' || type === 'MERCADO' ? 'comida' : 'otros')

export default async function ProviderPage({ params }: PageProps<'/prestadores/[slug]'>) {
  const p = await getProvider((await params).slug)
  if (!p) notFound()

  const [atractivos, todos] = await Promise.all([listAttractions({ sort: 'nombre' }), listProviders({ sort: 'nombre' })])
  const nombre = titulo(p.trade_name)
  const tipo = PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES] ?? p.type
  const esHospedaje = TIPOS_HOSPEDAJE.includes(p.type)
  const registro = leerRegistro(p.description)
  const hosp = registro?.tipo === 'hospedaje' ? registro : null
  const rest = registro?.tipo === 'restaurante' ? registro : null
  const estrellas = hosp?.estrellas ?? 0
  const mincetur = p.description?.includes('MINCETUR')
  const distrito = p.district ? titulo(p.district) : null

  const propia = fotoDemoLocal(p.slug) ?? p.cover_image_url
  const imagenesIa = imagenesPrestadores(todos)
  const imagen = propia ?? imagenesIa.get(p.slug) ?? null
  const esIa = !propia && !!imagen

  // Ubicación: punto exacto si existe; si no, los atractivos de su distrito (el registro no publica la dirección)
  const origen = p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null
  const enCiudad = CIUDAD_HUAMANGA.includes(normalizar(p.district))
  const cercanos = origen
    ? atractivos
        .map((a) => ({ a, m: distanceMeters(origen, { lat: a.latitude, lng: a.longitude }) as number | null }))
        .sort((x, y) => x.m! - y.m!)
        .filter(({ m }) => m! < 30_000)
    : atractivos
        .filter((a) => normalizar(a.district) === normalizar(p.district) || (enCiudad && normalizar(a.district) === 'AYACUCHO'))
        .map((a) => ({ a, m: null as number | null }))
  const zona = enCiudad ? 'la ciudad de Huamanga' : distrito ? `el distrito de ${distrito}` : 'la zona'
  const grupo = grupoDe(p.type)
  const vecinos = todos
    .filter((o) => o.slug !== p.slug && grupoDe(o.type) === grupo && normalizar(o.district) === normalizar(p.district))
    .slice(0, 3)
  const tituloVecinos = grupo === 'hospedaje' ? 'Otros hospedajes' : grupo === 'comida' ? 'Otros lugares para comer' : 'Otros servicios'

  const datos: [string, string][] = hosp
    ? [
        ['Tipo', `${hosp.clase}${estrellas ? ` ${estrellas} ★` : ''}`],
        ['Categoría', hosp.categoria],
        ['Habitaciones', String(hosp.habitaciones)],
        ['Camas', String(hosp.camas)],
        ['Distrito', distrito ?? 'Sin dato'],
      ]
    : rest
      ? ([
          ['Tipo', rest.clase],
          ['Categoría', textoTenedores(rest.tenedores)],
          rest.mesas != null && ['Mesas', String(rest.mesas)],
          rest.sillas != null && ['Sillas', String(rest.sillas)],
          ['Distrito', distrito ?? 'Sin dato'],
        ].filter(Boolean) as [string, string][])
      : [
          ['Tipo', tipo],
          ['Distrito', distrito ?? 'Sin dato'],
          ['Ubicación', origen ? 'Verificada en OpenStreetMap' : 'Sin publicar'],
        ]
  const enlaces = [
    ['Sitio web', p.website],
    ['Facebook', p.facebook],
    ['Instagram', p.instagram],
  ].filter(([, v]) => v) as [string, string][]
  const busqueda = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([nombre, p.address, distrito, 'Ayacucho, Perú'].filter(Boolean).join(', '))}`
  const descripcion = descripcionLibre(p.description)
  const sobre = hosp
    ? `${hosp.clase} ${hosp.categoria === 'Sin categoría' ? 'sin categoría asignada' : `de categoría ${hosp.categoria.toLowerCase()}`} en ${zona}, con ${hosp.habitaciones} habitaciones y ${hosp.camas} camas.`
    : rest
      ? `${rest.clase} de ${textoTenedores(rest.tenedores)} en ${zona}${rest.mesas && rest.sillas ? `, con ${rest.mesas} mesas y ${rest.sillas} sillas` : ''}.`
      : descripcion || `${tipo} en ${zona}.`

  return (
    <article>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': SCHEMA_TYPE[p.type] ?? 'LocalBusiness', name: nombre,
        description: p.description, telephone: p.phone ?? undefined, url: p.website ?? undefined,
        address: { '@type': 'PostalAddress', streetAddress: p.address ?? undefined, addressLocality: p.district, addressRegion: 'Ayacucho', addressCountry: 'PE' },
        ...(origen && { geo: { '@type': 'GeoCoordinates', latitude: origen.lat, longitude: origen.lng } }),
      }} />

      {/* Portada */}
      <header className="relative overflow-hidden bg-stone-900 text-white">
        {imagen && <Image src={imagen} alt={esIa ? '' : `Fotografía de ${nombre}`} fill priority sizes="100vw" className="object-cover opacity-75" />}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/45 to-stone-950/10" />
        <div className="relative mx-auto flex min-h-[400px] max-w-6xl flex-col justify-end px-4 pb-10 pt-16">
          <nav aria-label="Ruta de navegación" className="text-xs text-white/80">
            <Link href="/" className="hover:underline">Inicio</Link> › <Link href="/prestadores" className="hover:underline">Directorio de servicios</Link> › {nombre}
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold">{tipo}</span>
            {mincetur && <span className="rounded-full bg-andes-600 px-3 py-1 text-xs font-semibold">✓ Registro MINCETUR</span>}
            {rest && <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/40">{textoTenedores(rest.tenedores)}</span>}
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{nombre}</h1>
          {estrellas > 0 && <p className="mt-1 text-xl text-amber-300" aria-label={`${estrellas} estrellas`}>{'★'.repeat(estrellas)}</p>}
          <p className="mt-2 text-white/85">{[p.address, distrito && `distrito de ${distrito}`, 'región Ayacucho'].filter(Boolean).join(' · ')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {esHospedaje && <Link href={`/reservas?hospedaje=${p.slug}`} className="btn-primary">Solicitar reserva</Link>}
            {origen ? (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${origen.lat},${origen.lng}`} target="_blank" rel="noopener noreferrer" className={esHospedaje ? 'btn border border-white/70 text-white hover:bg-white/10' : 'btn-primary'}>Cómo llegar ↗</a>
            ) : (
              <a href={busqueda} target="_blank" rel="noopener noreferrer" className={esHospedaje ? 'btn border border-white/70 text-white hover:bg-white/10' : 'btn-primary'}>Buscar en Google Maps ↗</a>
            )}
            {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="btn border border-white/70 text-white hover:bg-white/10">Sitio web ↗</a>}
          </div>
          {esIa && <p className="mt-4 text-xs text-white/70">Imagen ilustrativa (IA): no muestra este establecimiento.</p>}
        </div>
      </header>

      {/* Datos rápidos */}
      <section className="border-b border-line bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-3 lg:grid-cols-5">
          {datos.map(([t, v]) => (
            <div key={t}>
              <dt className="text-xs uppercase tracking-wide text-muted">{t}</dt>
              <dd className="mt-1 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="font-display text-2xl font-semibold">Sobre el establecimiento</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink/90">{sobre}</p>
          {registro && descripcion && <p className="mt-3 text-ink/80">{descripcion}</p>}

          {(p.services || p.phone || p.email || enlaces.length > 0) && (
            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {p.services && (
                <div className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm font-semibold text-andes-700">Servicios</dt>
                  <dd className="mt-1 whitespace-pre-line text-sm">{p.services}</dd>
                </div>
              )}
              {(p.phone || p.email) && (
                <div className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm font-semibold text-andes-700">Contacto del establecimiento</dt>
                  <dd className="mt-1 space-y-1 text-sm">
                    {p.phone && <a href={`tel:${p.phone.replace(/\s/g, '')}`} className="block text-brand-600">{p.phone}</a>}
                    {p.email && <a href={`mailto:${p.email}`} className="block text-brand-600">{p.email}</a>}
                  </dd>
                </div>
              )}
              {enlaces.length > 0 && (
                <div className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm font-semibold text-andes-700">En internet</dt>
                  <dd className="mt-1 flex flex-wrap gap-3 text-sm">
                    {enlaces.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">{label} ↗</a>)}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {esHospedaje && (
            <section className="mt-10 flex flex-col gap-4 rounded-2xl bg-crema p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">¿Quieres alojarte aquí?</h2>
                <p className="mt-1 text-sm text-muted">Prepara tu solicitud con fechas y número de huéspedes. Tarifas y disponibilidad: consultar con el establecimiento.</p>
              </div>
              <Link href={`/reservas?hospedaje=${p.slug}`} className="btn-primary shrink-0">Solicitar reserva</Link>
            </section>
          )}

          {p.type === 'RESTAURANTE' && (
            <section className="mt-10 flex flex-col gap-4 rounded-2xl bg-crema p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">¿Qué pedir en Ayacucho?</h2>
                <p className="mt-1 text-sm text-muted">Puca picante, mondongo, cuy con qapchi, pachamanca y chicha de jora. Horarios, carta y precios: consúltalos con el establecimiento.</p>
              </div>
              <Link href="/gastronomia#platos" className="btn-primary shrink-0">Ver platos típicos</Link>
            </section>
          )}

          <section className="mt-10 rounded-2xl border border-line bg-white p-5 text-sm">
            <h2 className="font-display text-xl font-semibold">Origen de los datos</h2>
            <p className="mt-2 text-muted">
              {rest && mincetur
                ? 'Nombre comercial, dirección, categoría y capacidad tomados del Directorio Nacional de Prestadores de Servicios Turísticos Calificados del MINCETUR. No publicamos datos del titular. Horarios, carta y precios: confírmalos con el establecimiento.'
                : mincetur
                  ? 'Datos tomados del Directorio Nacional de Prestadores de Servicios Turísticos Calificados del MINCETUR. El registro no publica la dirección exacta, las tarifas ni la disponibilidad: confírmalas con el establecimiento.'
                  : 'Ubicación tomada de OpenStreetMap. Horarios, carta y precios: confírmalos con el establecimiento.'}
            </p>
          </section>
        </div>

        {/* Lateral */}
        <aside className="space-y-6">
          {(origen || cercanos.length > 0) && (
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <Map
                height={280}
                zoom={15}
                titulo={origen ? `Ubicación de ${nombre}` : `Qué visitar en ${zona}`}
                points={[
                  ...(origen ? [{ id: p.id, lat: origen.lat, lng: origen.lng, title: nombre, subtitle: tipo, layer: providerLayer(p.type) }] : []),
                  ...cercanos.slice(0, 8).map(({ a, m }) => ({
                    id: a.id, lat: a.latitude, lng: a.longitude, title: a.name,
                    subtitle: m != null ? `A ${formatDistance(m)} · ${a.categories?.name ?? ''}` : a.categories?.name,
                    href: `/atractivos/${a.slug}`, layer: 'ATRACTIVO', image: a.cover_image_url, secundario: !!origen,
                  })),
                ]}
              />
              <div className="p-5">
                <h2 className="font-display text-xl font-semibold">{origen ? 'Ubicación' : `Qué visitar en ${zona}`}</h2>
                {origen ? (
                  <>
                    <p className="mt-1 text-sm text-muted">{p.address}</p>
                    <MapLinks lat={origen.lat} lng={origen.lng} />
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted">
                      {p.address
                        ? `Dirección registrada: ${p.address}. Aún no tenemos el punto exacto en el mapa, que muestra los atractivos de ${zona}.`
                        : `El registro no publica la ubicación exacta del establecimiento. El mapa muestra los atractivos de ${zona}.`}
                    </p>
                    <a href={busqueda} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-3">Buscar el establecimiento en Google Maps ↗</a>
                  </>
                )}
              </div>
            </section>
          )}

          {vecinos.length > 0 && (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="font-display text-xl font-semibold">{tituloVecinos} en {enCiudad ? 'Huamanga' : distrito}</h2>
              <ul className="mt-3 space-y-3">
                {vecinos.map((o) => {
                  const img = fotoDemoLocal(o.slug) ?? o.cover_image_url ?? imagenesIa.get(o.slug)
                  const reg = leerRegistro(o.description)
                  return (
                    <li key={o.id}>
                      <Link href={`/prestadores/${o.slug}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-crema">
                        <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-crema">
                          {img && <Image src={img} alt="" fill sizes="64px" className="object-cover" />}
                        </span>
                        <span className="text-sm">
                          <span className="block font-semibold leading-snug">{titulo(o.trade_name)}</span>
                          <span className="text-xs text-muted">{reg ? resumenRegistro(reg) : PROVIDER_TYPES[o.type as keyof typeof PROVIDER_TYPES]}</span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-xl font-semibold">Emergencias</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {EMERGENCIAS.map((x) => (
                <li key={x.numero} className="flex justify-between"><span>{x.servicio}</span><a href={`tel:${x.numero}`} className="font-semibold text-brand-600">{x.numero}</a></li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {cercanos.length > 0 && (
        <section className="bg-crema py-14">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="font-display text-3xl font-semibold">Qué visitar cerca</h2>
            <p className="mt-1 text-muted">{origen ? 'Destinos a poca distancia del establecimiento.' : `Destinos en ${zona}.`}</p>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {cercanos.slice(0, 3).map(({ a, m }) => (
                <div key={a.id}>
                  {m != null && <p className="mb-2 text-xs font-semibold text-andes-700">A {formatDistance(m)} en línea recta</p>}
                  <AttractionCard a={a} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  )
}
