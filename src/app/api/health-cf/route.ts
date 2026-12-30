import { NextResponse } from "next/server";
import { Pool } from "pg";
import { getCloudflareRequestContext } from "@/lib/cloudflare-env";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const cf = getCloudflareRequestContext();
  const hasHyperdrive = Boolean(cf?.env?.HYPERDRIVE?.connectionString);

  let pgOk = false;
  let pgError: string | null = null;
  let prismaCampuses: number | null = null;
  let prismaError: string | null = null;

  if (hasHyperdrive && cf?.env?.HYPERDRIVE?.connectionString) {
    const pool = new Pool({
      connectionString: cf.env.HYPERDRIVE.connectionString,
      max: 1,
    });
    try {
      const res = await pool.query("SELECT 1 AS ok");
      pgOk = res.rows?.[0]?.ok === 1;
    } catch (err: any) {
      pgError = err?.message || String(err);
    } finally {
      try {
        await pool.end();
      } catch {}
    }
  }

  try {
    prismaCampuses = await prisma.campus.count();
  } catch (err: any) {
    prismaError = err?.message || String(err);
  }

  return NextResponse.json({
    ok: pgOk && prismaCampuses !== null,
    hasCloudflareContext: Boolean(cf),
    hasHyperdrive,
    pgOk,
    pgError,
    prismaCampuses,
    prismaError,
    durationMs: Date.now() - startedAt,
  });
}
