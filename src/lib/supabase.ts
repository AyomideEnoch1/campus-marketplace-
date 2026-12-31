import { createClient } from "@supabase/supabase-js";

function normalizeSupabaseUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (/^https?:\/\/.+/i.test(trimmed)) {
    return trimmed;
  }
  return "https://placeholder.supabase.co";
}

const supabaseUrl = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseAnonKey =
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim() || "placeholder-anon-key";
const supabaseServiceKey =
  (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim() || supabaseAnonKey;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Upload helper for Supabase Storage (e.g. 'marketplace' bucket)
 */
export async function uploadToSupabase(
  bucket: string,
  path: string,
  file: File | Blob | Buffer,
  contentType?: string
): Promise<{ url: string | null; error: Error | null }> {
  try {
    const runtimeUrl = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
    if (runtimeUrl === "https://placeholder.supabase.co") {
      return { url: null, error: new Error("Supabase URL is not configured") };
    }
    const runtimeKey =
      (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim() ||
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim() ||
      supabaseServiceKey;

    const client =
      runtimeUrl === supabaseUrl && runtimeKey === supabaseServiceKey
        ? supabaseAdmin
        : createClient(runtimeUrl, runtimeKey);

    const { data, error } = await client.storage.from(bucket).upload(path, file, {
      contentType: contentType || "image/jpeg",
      cacheControl: "31536000",
      upsert: true,
    });

    if (error) {
      return { url: null, error };
    }

    const { data: publicUrlData } = client.storage.from(bucket).getPublicUrl(data.path);
    return { url: publicUrlData.publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err };
  }
}
