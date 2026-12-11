export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

function looksConfigured(value: string) {
  return Boolean(value) && !/your[-_]?project|example|placeholder|changeme/i.test(value);
}

export const isSupabaseConfigured =
  looksConfigured(SUPABASE_URL) &&
  looksConfigured(SUPABASE_ANON_KEY) &&
  SUPABASE_URL.startsWith("http") &&
  SUPABASE_ANON_KEY.length > 40;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const DEMO_MODE = !isSupabaseConfigured;

export const DEMO_WRITE_MESSAGE =
  "Demo mode — this app is showing curated sample content because Supabase is not configured. Nothing was saved. Add your Supabase keys to .env.local to enable real accounts and data.";
