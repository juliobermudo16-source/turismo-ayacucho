/**
 * Platos y bebidas tradicionales de Ayacucho (documento de especificación, sección 1.1).
 * Descripciones generales de cada preparación; "dónde probar" solo enlaza a establecimientos
 * verificados del portal o a secciones del directorio.
 * Las imágenes, cuando existen, son ilustraciones generadas con IA en Google Stitch.
 */

export type Grupo = 'platos' | 'bebidas' | 'panaderia'

export type Plato = {
  slug: string
  nombre: string
  etiqueta: string
  grupo: Grupo
  descripcion: string
  dondeProbar: { texto: string; href: string }
  imagen?: string
}

export const GRUPOS_GASTRONOMIA: { clave: '' | Grupo; etiqueta: string }[] = [
  { clave: '', etiqueta: 'Todo' },
  { clave: 'platos', etiqueta: 'Platos típicos' },
  { clave: 'bebidas', etiqueta: 'Bebidas y macerados' },
  { clave: 'panaderia', etiqueta: 'Panadería y mercados' },
]

const RESTAURANTES = { texto: 'Restaurantes del directorio', href: '/gastronomia#donde-comer' }
const MERCADO = { texto: 'Mercado Nery García Zárate', href: '/prestadores/mercado-nery-garcia-zarate-ayacucho' }

const LISTA: Omit<Plato, 'imagen'>[] = [
  { slug: 'puca-picante', nombre: 'Puca picante', etiqueta: 'Plato bandera', grupo: 'platos',
    descripcion: 'Guiso de papa en salsa roja de ají panca y maní tostado, servido con arroz y chicharrón de cerdo.', dondeProbar: RESTAURANTES },
  { slug: 'mondongo', nombre: 'Mondongo ayacuchano', etiqueta: 'Caldo festivo', grupo: 'platos',
    descripcion: 'Sopa espesa de maíz pelado con carne de res y cerdo, cocida durante horas; infaltable en celebraciones.', dondeProbar: MERCADO },
  { slug: 'cuy-y-qapchi', nombre: 'Cuy con qapchi', etiqueta: 'Tradición andina', grupo: 'platos',
    descripcion: 'Cuy frito servido con papas nativas y qapchi, una crema de queso fresco con hierbas y ají.', dondeProbar: RESTAURANTES },
  { slug: 'pachamanca', nombre: 'Pachamanca', etiqueta: 'Horno de tierra', grupo: 'platos',
    descripcion: 'Carnes, papas, habas y humitas cocidas bajo tierra con piedras calientes y hierbas aromáticas.', dondeProbar: RESTAURANTES },
  { slug: 'chicha', nombre: 'Chicha de jora y de molle', etiqueta: 'Bebida ancestral', grupo: 'bebidas',
    descripcion: 'Bebidas fermentadas tradicionales: de maíz germinado (jora) o de frutos de molle, servidas en las picanterías.', dondeProbar: RESTAURANTES },
  { slug: 'macerados', nombre: 'Macerados del valle de Huanta', etiqueta: 'Licores del valle', grupo: 'bebidas',
    descripcion: 'Licores artesanales de frutas del valle, como lúcuma, chirimoya o tuna, macerados en aguardiente.', dondeProbar: { texto: 'Ruta Esmeralda de los Andes', href: '/planificador#esmeralda-de-los-andes-y-lagunas' } },
  { slug: 'pan-chapla', nombre: 'Pan chapla y quesos', etiqueta: 'Panadería', grupo: 'panaderia',
    descripcion: 'Pan redondo y plano horneado en horno de leña, ideal con queso fresco andino.', dondeProbar: MERCADO },
  { slug: 'cafe-cacao', nombre: 'Café y cacao del VRAEM', etiqueta: 'Selva alta', grupo: 'bebidas',
    descripcion: 'Cafés de altura y cacao fino de aroma cultivados en la provincia de La Mar.', dondeProbar: { texto: 'Ruta Selva alta y cacao', href: '/planificador#selva-alta-y-ruta-del-cacao' } },
]

/** Cada plato tiene su propia ilustración generada con IA en Stitch (`public/images/ia-stitch/plato-*.webp`). */
export const PLATOS: Plato[] = LISTA.map((p) => ({ ...p, imagen: `/images/ia-stitch/plato-${p.slug}.webp` }))
