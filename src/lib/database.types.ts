import type { SongSection } from './song-sections'

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '12'
  }
  public: {
    Tables: {
      songs: {
        Row: {
          created_at: string
          id: string
          lyrics: string
          sections: SongSection[]
          song_key: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          lyrics: string
          sections?: SongSection[]
          song_key?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          lyrics?: string
          sections?: SongSection[]
          song_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

export type Song = Database['public']['Tables']['songs']['Row']
