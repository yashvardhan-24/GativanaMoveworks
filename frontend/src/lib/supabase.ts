"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { siteConfig } from "./site-config";

let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (siteConfig.authMode !== "supabase") return null;
  if (!siteConfig.supabaseUrl || !siteConfig.supabaseAnonKey) return null;
  if (!cachedClient) {
    cachedClient = createClient(siteConfig.supabaseUrl, siteConfig.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}
