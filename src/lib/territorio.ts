/**
 * Zonificación territorial y asistencia al turista (documento de especificación, secciones 4.1 y 7.2).
 * Altitudes de las capitales provinciales: valores del documento, contrastados con el modelo de
 * terreno SRTM en Huanta, Vilcas Huamán, Huancasancos y Puquio (diferencias menores a 15 m).
 */

export type Provincia = { nombre: string; capital: string; altitud: number; vocacion: string; corredor: 'norte' | 'sur' }

export const PROVINCIAS: Provincia[] = [
  { nombre: 'Huamanga', capital: 'Ayacucho', altitud: 2761, vocacion: 'Histórico, religioso, artesanal y arqueológico', corredor: 'norte' },
  { nombre: 'Huanta', capital: 'Huanta', altitud: 2628, vocacion: 'Ecológico, frutícola y de aventura', corredor: 'norte' },
  { nombre: 'La Mar', capital: 'San Miguel', altitud: 2661, vocacion: 'Selva alta y agroturismo (VRAEM)', corredor: 'norte' },
  { nombre: 'Cangallo', capital: 'Cangallo', altitud: 2577, vocacion: 'Cataratas y cultura morochuca', corredor: 'norte' },
  { nombre: 'Vilcas Huamán', capital: 'Vilcas Huamán', altitud: 3490, vocacion: 'Arqueología inca y lagunas', corredor: 'norte' },
  { nombre: 'Víctor Fajardo', capital: 'Huancapi', altitud: 3081, vocacion: 'Naturaleza (Millpu) y arte de Sarhua', corredor: 'norte' },
  { nombre: 'Huanca Sancos', capital: 'Huancasancos', altitud: 3408, vocacion: 'Geológico y termal', corredor: 'norte' },
  { nombre: 'Sucre', capital: 'Querobamba', altitud: 3502, vocacion: 'Paisajes y cañones', corredor: 'norte' },
  { nombre: 'Lucanas', capital: 'Puquio', altitud: 3214, vocacion: 'Pampa Galeras y Valle del Sondondo', corredor: 'sur' },
  { nombre: 'Parinacochas', capital: 'Coracora', altitud: 3175, vocacion: 'Lago Parinacochas', corredor: 'sur' },
  { nombre: 'Páucar del Sara Sara', capital: 'Pausa', altitud: 2524, vocacion: 'Alta montaña (volcán Sara Sara)', corredor: 'sur' },
]

export const MATRIZ_ALTITUD = [
  { zona: 'Selva alta (VRAEM)', rango: '500 – 1 500 m', destinos: 'La Mar (Ayna – San Francisco, Santa Rosa)', recomendacion: 'Clima cálido y húmedo. Repelente, ropa ligera, bloqueador y vacuna contra la fiebre amarilla.' },
  { zona: 'Valle interandino', rango: '2 400 – 2 900 m', destinos: 'Huamanga, Huanta, Cangallo, Pausa', recomendacion: 'Clima seco y templado. Ideal para el primer día de aclimatación.' },
  { zona: 'Quechua alta y suni', rango: '3 000 – 3 800 m', destinos: 'Quinua, Vilcashuamán, Millpu, Puquio, Coracora', recomendacion: 'Radiación UV alta y frío al atardecer. Hidratación, bloqueador, calzado de caminata y cortavientos.' },
  { zona: 'Puna y alta montaña', rango: '3 900 – 5 500 m', destinos: 'Pampa Galeras, Titankayocc, Sara Sara', recomendacion: 'Riesgo de soroche. Evita caminatas exigentes el primer día; ropa térmica y revisar las lluvias (enero a marzo).' },
]

export const ASISTENCIA = [
  { titulo: 'Emergencias policiales', detalle: 'Policía Nacional del Perú, línea gratuita.', telefono: '105' },
  { titulo: 'Emergencias médicas (SAMU)', detalle: 'Atención prehospitalaria, línea gratuita.', telefono: '106' },
  { titulo: 'Bomberos', detalle: 'Cuerpo General de Bomberos Voluntarios del Perú.', telefono: '116' },
  { titulo: 'iPerú', detalle: 'Información y asistencia al turista de PromPerú, atención las 24 horas.', telefono: '01 574 8000' },
] as const
