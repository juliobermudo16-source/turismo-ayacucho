import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Work_Sans } from 'next/font/google'
import './globals.css'

const workSans = Work_Sans({ variable: '--font-work-sans', subsets: ['latin'] })
const playfair = Playfair_Display({ variable: '--font-playfair', subsets: ['latin'], weight: ['500', '600', '700'] })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Turismo Ayacucho — Plataforma turística', template: '%s | Turismo Ayacucho' },
  description:
    'Descubre atractivos turísticos, alojamientos, restaurantes y eventos de Ayacucho. Mapa interactivo y planificador de itinerarios.',
  openGraph: { type: 'website', locale: 'es_PE', siteName: 'Turismo Ayacucho' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#c2410c',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${workSans.variable} ${playfair.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}
