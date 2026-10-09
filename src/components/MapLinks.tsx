/**
 * Botones que abren la ubicación en Google Maps (enlaces públicos, sin clave de API ni cuenta de facturación).
 */
export function MapLinks({ lat, lng }: { lat: number; lng: number }) {
  const place = `${lat},${lng}`
  return (
    <div className="mt-3 flex flex-wrap gap-3">
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${place}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary"
      >
        Cómo llegar
      </a>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${place}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary"
      >
        Ver en Google Maps
      </a>
    </div>
  )
}
