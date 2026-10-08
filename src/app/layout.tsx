import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })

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
    <html lang="es" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}
