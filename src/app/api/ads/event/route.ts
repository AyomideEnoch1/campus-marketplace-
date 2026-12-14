import { NextResponse } from "next/server";
import { recordAdEvent } from "@/lib/ads-db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const BOT_UA_PATTERN =
  /bot|crawler|spider|crawling|headless|lighthouse|pingdom|uptimerobot|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|meta-externalagent|gptbot|bytespider|claudebot|reflectionbot|elevenlabscrawler|mj12bot|seranking/i;

export async function POST(request: Request) {
  try {
    const ua = request.headers.get("user-agent") || "";
    if (!ua || BOT_UA_PATTERN.test(ua)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const body = await request.json().catch(() => null);
    const campaignId = typeof body?.campaignId === "string" ? body.campaignId.trim() : "";
    const eventType = body?.eventType === "CLICK" ? "CLICK" : body?.eventType === "IMPRESSION" ? "IMPRESSION" : null;

    if (!campaignId || !eventType) {
      return NextResponse.json({ ok: false, error: "Invalid ad event" }, { status: 400 });
    }

    // Anti-click-fraud & impression deduplication per IP + campaign
    const ip = getClientIp(request);
    const windowMs = eventType === "CLICK" ? 5 * 60 * 1000 : 2 * 60 * 1000;
    const maxAllowed = eventType === "CLICK" ? 2 : 3;
    const rl = checkRateLimit(`ad:${eventType}:${ip}:${campaignId}`, maxAllowed, windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }

    const result = await recordAdEvent(campaignId, eventType);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
