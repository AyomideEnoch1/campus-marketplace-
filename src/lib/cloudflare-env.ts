import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CloudflareWorkerBindings {
  HYPERDRIVE?: {
    connectionString: string;
  };
  MEDIA_BUCKET?: {
    put(
      key: string,
      value: ArrayBuffer | ArrayBufferView | ReadableStream | string | Blob,
      options?: {
        httpMetadata?: {
          contentType?: string;
          cacheControl?: string;
        };
      }
    ): Promise<unknown>;
    get(key: string): Promise<unknown>;
    delete(key: string): Promise<void>;
  };
  R2_PUBLIC_URL?: string;
  NEXT_PUBLIC_R2_PUBLIC_URL?: string;
  [key: string]: unknown;
}

/**
 * Safely returns Cloudflare Workers bindings (`env`) when running inside
 * Cloudflare Workers / `wrangler dev`, or `null` when running on Node/Vercel.
 */
export function getCloudflareEnv(): CloudflareWorkerBindings | null {
  try {
    const ctx = getCloudflareContext();
    return (ctx?.env as CloudflareWorkerBindings) ?? null;
  } catch {
    return null;
  }
}
