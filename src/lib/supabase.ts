import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const defaultSupabaseUrl = 'https://exfuqwxmifevimgvyhhz.supabase.co'
const defaultSupabasePublishableKey =
  'sb_publishable_rJ9zJBZAklUQvalPk3IJ8w_kH4dYKTC'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || defaultSupabaseUrl
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || defaultSupabasePublishableKey

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient<Database>(supabaseUrl, supabaseAnonKey)
    : null
