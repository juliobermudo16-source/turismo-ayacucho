// Generado desde Supabase (generate_typescript_types). Regenerar tras cada migración.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Rel = { foreignKeyName: string; columns: string[]; isOneToOne: boolean; referencedRelation: string; referencedColumns: string[] }

export type Database = {
  __InternalSupabase: { PostgrestVersion: '14.18' }
  public: {
    Tables: {
      attractions: {
        Row: {
          accessibility: string | null; address: string | null; category_id: number; conservation: string | null
          contact: string | null; cover_credit: string | null; cover_image_url: string | null; created_at: string; created_by: string | null
          deleted_at: string | null; description: string | null; difficulty: string | null; district: string | null
          history: string | null; how_to_get_there: string | null; id: string; latitude: number; location: unknown
          longitude: number; name: string; prices: string | null; published_at: string | null; schedule: string | null
          services: string | null; slug: string; status: string; summary: string | null; updated_at: string
          updated_by: string | null; video_url: string | null
          province: string | null; altitude_m: number | null; road_km: number | null; road_minutes: number | null
          best_season: string | null; visit_duration: string | null; featured: boolean; gallery: Json
        }
        Insert: {
          accessibility?: string | null; address?: string | null; category_id: number; conservation?: string | null
          contact?: string | null; cover_image_url?: string | null; deleted_at?: string | null; description?: string | null
          difficulty?: string | null; district?: string | null; history?: string | null; how_to_get_there?: string | null
          id?: string; latitude: number; longitude: number; name: string; prices?: string | null; schedule?: string | null
          services?: string | null; slug: string; status?: string; summary?: string | null; video_url?: string | null
          cover_credit?: string | null; province?: string | null; altitude_m?: number | null; road_km?: number | null
          road_minutes?: number | null; best_season?: string | null; visit_duration?: string | null; featured?: boolean; gallery?: Json
        }
        Update: Partial<Database['public']['Tables']['attractions']['Insert']>
        Relationships: [Rel & { foreignKeyName: 'attractions_category_id_fkey'; referencedRelation: 'categories' }]
      }
      audit_logs: {
        Row: {
          action: string; id: number; ip: string | null; module: string; new_values: Json | null; occurred_at: string
          old_values: Json | null; record_id: string | null; user_agent: string | null; user_email: string | null; user_id: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      categories: {
        Row: { id: number; name: string; scope: string; slug: string }
        Insert: { name: string; scope: string; slug: string }
        Update: { name?: string; scope?: string; slug?: string }
        Relationships: []
      }
      events: {
        Row: {
          category: string; cover_image_url: string | null; created_at: string; created_by: string | null; deleted_at: string | null
          description: string | null; ends_at: string | null; id: string; latitude: number | null; location: unknown
          longitude: number | null; organizer: string | null; program: string | null; slug: string; starts_at: string
          status: string; title: string; updated_at: string; updated_by: string | null; venue: string | null
          province: string | null
        }
        Insert: {
          category: string; cover_image_url?: string | null; deleted_at?: string | null; description?: string | null
          ends_at?: string | null; id?: string; latitude?: number | null; longitude?: number | null; organizer?: string | null
          program?: string | null; slug: string; starts_at: string; status?: string; title: string; venue?: string | null
        }
        Update: Partial<Database['public']['Tables']['events']['Insert']>
        Relationships: []
      }
      estadisticas_visitantes: {
        Row: {
          anio: number; created_at: string; exonerados: number; extranjeros: number; fuente: string; id: number
          local_count: number; mes: number; nacionales: number; recurso: string; total: number; updated_at: string; updated_by: string | null
        }
        Insert: {
          anio: number; exonerados?: number; extranjeros?: number; fuente: string; local_count?: number; mes: number
          nacionales?: number; recurso: string; updated_by?: string | null
        }
        Update: Partial<Database['public']['Tables']['estadisticas_visitantes']['Insert']>
        Relationships: []
      }
      // Pendiente de regenerar con generate_typescript_types tras aplicar 20261015120000_hospedaje_agregado.sql
      estadisticas_hospedaje: {
        Row: {
          anio: number; arribos: number | null; arribos_extranjeros: number | null; arribos_nacionales: number | null
          created_at: string; establecimientos: number; fuente: string; habitaciones_ocupadas: number | null
          habitaciones_ofertadas: number | null; id: number; mes: number; pernoctaciones: number | null
          pernoctaciones_extranjeros: number | null; pernoctaciones_nacionales: number | null; plazas_ofertadas: number | null
          provincia: string; publicable: boolean; tipo: string; updated_at: string; updated_by: string | null
        }
        Insert: {
          anio: number; establecimientos: number; mes: number; provincia: string; publicable?: boolean; tipo: string
          arribos?: number | null; arribos_extranjeros?: number | null; arribos_nacionales?: number | null
          habitaciones_ocupadas?: number | null; habitaciones_ofertadas?: number | null; pernoctaciones?: number | null
          pernoctaciones_extranjeros?: number | null; pernoctaciones_nacionales?: number | null; plazas_ofertadas?: number | null
        }
        Update: Partial<Database['public']['Tables']['estadisticas_hospedaje']['Insert']>
        Relationships: []
      }
      routes: {
        Row: {
          attraction_slugs: string[]; best_season: string | null; created_at: string; difficulty: string | null
          duration: string; id: number; itinerary: string; max_altitude_m: number | null; name: string
          provinces: string; slug: string; sort: number; status: string; summary: string; updated_at: string
          referencial: boolean
        }
        Insert: {
          attraction_slugs?: string[]; best_season?: string | null; difficulty?: string | null; duration: string
          itinerary: string; max_altitude_m?: number | null; name: string; provinces: string; slug: string
          sort?: number; status?: string; summary: string
        }
        Update: Partial<Database['public']['Tables']['routes']['Insert']>
        Relationships: []
      }
      permissions: {
        Row: { code: string; description: string }
        Insert: { code: string; description: string }
        Update: { code?: string; description?: string }
        Relationships: []
      }
      profiles: {
        Row: { created_at: string; full_name: string | null; id: string; role_code: string; updated_at: string }
        Insert: { full_name?: string | null; id: string; role_code?: string }
        Update: { full_name?: string | null; role_code?: string }
        Relationships: [Rel & { foreignKeyName: 'profiles_role_code_fkey'; referencedRelation: 'roles' }]
      }
      providers: {
        Row: {
          address: string | null; cover_image_url: string | null; created_at: string; created_by: string | null
          deleted_at: string | null; description: string | null; district: string | null; email: string | null
          facebook: string | null; id: string; instagram: string | null; latitude: number | null; location: unknown
          longitude: number | null; owner_id: string | null; phone: string | null; price_range: number | null
          representative: string | null; ruc: string | null; services: string | null; slug: string; status: string
          status_notes: string | null; trade_name: string; type: string; updated_at: string; updated_by: string | null
          website: string | null
        }
        Insert: {
          address?: string | null; cover_image_url?: string | null; deleted_at?: string | null; description?: string | null
          district?: string | null; email?: string | null; facebook?: string | null; id?: string; instagram?: string | null
          latitude?: number | null; longitude?: number | null; owner_id?: string | null; phone?: string | null
          price_range?: number | null; representative?: string | null; ruc?: string | null; services?: string | null
          slug: string; status?: string; status_notes?: string | null; trade_name: string; type: string; website?: string | null
        }
        Update: Partial<Database['public']['Tables']['providers']['Insert']>
        Relationships: []
      }
      role_permissions: {
        Row: { permission_code: string; role_code: string }
        Insert: { permission_code: string; role_code: string }
        Update: { permission_code?: string; role_code?: string }
        Relationships: []
      }
      roles: {
        Row: { code: string; name: string }
        Insert: { code: string; name: string }
        Update: { code?: string; name?: string }
        Relationships: []
      }
      visitor_stats: {
        Row: { foreign_visitors: number; id: number; month: number; national_visitors: number; year: number }
        Insert: { foreign_visitors?: number; month: number; national_visitors?: number; year: number }
        Update: { foreign_visitors?: number; month?: number; national_visitors?: number; year?: number }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      has_permission: { Args: { p: string }; Returns: boolean }
      nearby_places: {
        Args: { lat: number; lng: number; radius_m?: number }
        Returns: { id: string; kind: string; latitude: number; longitude: number; meters: number; name: string; slug: string }[]
      }
      provider_transition_allowed: { Args: { from_status: string; to_status: string }; Returns: boolean }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
