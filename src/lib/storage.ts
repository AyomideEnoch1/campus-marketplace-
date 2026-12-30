import { getCloudflareEnv } from "@/lib/cloudflare-env";
import { uploadToSupabase } from "@/lib/supabase";

export interface UploadMediaResult {
  url: string | null;
  provider: "r2" | "supabase" | "none";
  error?: string;
}

/**
 * Uploads a media buffer with zero-downtime dual-provider support:
 * 1. Cloudflare R2 (`MEDIA_BUCKET` binding + `R2_PUBLIC_URL`) when enabled on Workers
 * 2. Supabase Storage fallback (keeps working seamlessly until R2 cutover)
 */
export async function uploadMediaFile(params: {
  key: string;
  buffer: Buffer | Uint8Array;
  contentType: string;
}): Promise<UploadMediaResult> {
  const { key, buffer, contentType } = params;

  // 1. Try Cloudflare R2 if MEDIA_BUCKET binding is attached
  try {
    const cfEnv = getCloudflareEnv();
    const bucket = cfEnv?.MEDIA_BUCKET;
    const publicBaseUrl = (
      cfEnv?.R2_PUBLIC_URL ||
      cfEnv?.NEXT_PUBLIC_R2_PUBLIC_URL ||
      process.env.R2_PUBLIC_URL ||
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
      ""
    )
      .trim()
      .replace(/\/+$/, "");

    if (bucket && publicBaseUrl) {
      await bucket.put(key, buffer, {
        httpMetadata: {
          contentType: contentType || "image/jpeg",
          cacheControl: "public, max-age=31536000, immutable",
        },
      });
      return {
        url: `${publicBaseUrl}/${key.replace(/^\/+/, "")}`,
        provider: "r2",
      };
    }
  } catch (r2Err: any) {
    console.warn("[Storage] R2 upload failed, falling back to Supabase:", r2Err?.message || r2Err);
  }

  // 2. Fallback to Supabase Storage
  try {
    const { url: supabaseUrl, error: sbErr } = await uploadToSupabase(
      "marketplace",
      key,
      Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer),
      contentType
    );

    if (supabaseUrl && !sbErr) {
      return { url: supabaseUrl, provider: "supabase" };
    }
    return {
      url: null,
      provider: "none",
      error: sbErr?.message || "Cloud storage upload failed",
    };
  } catch (sbCatchErr: any) {
    return {
      url: null,
      provider: "none",
      error: sbCatchErr?.message || "Cloud storage upload failed",
    };
  }
}
