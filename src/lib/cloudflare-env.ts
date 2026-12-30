import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CloudflareWorkerBindings {
  DB?: unknown;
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

/**
 * Returns both `env` and the per-request `ctx` (ExecutionContext) when running
 * inside Cloudflare Workers. Keying request-scoped I/O (like Hyperdrive pools)
 * by `ctx` ensures connections are NEVER shared across different HTTP requests.
 */
export function getCloudflareRequestContext(): {
  env: CloudflareWorkerBindings;
  ctx: object;
} | null {
  try {
    const cf = getCloudflareContext();
    if (!cf?.env || !cf?.ctx) return null;
    return {
      env: cf.env as CloudflareWorkerBindings,
      ctx: cf.ctx as object,
    };
  } catch {
    return null;
  }
}
