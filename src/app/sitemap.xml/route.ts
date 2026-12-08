import { NextResponse } from "next/server";
import xnEntries from "@/data/sitemap-xn.json";
import ojaSquareEntries from "@/data/sitemap-ojacampusmarketsquare.json";

export const dynamic = "force-dynamic";

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  priority?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderSitemapXml(entries: SitemapEntry[]): string {
  const urlsXml = entries
    .map((entry) => {
      const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) {
        parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      }
      if (entry.priority) {
        parts.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
      }
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlsXml,
    "</urlset>",
  ].join("\n");
}

function selectEntriesForHost(hostHeader: string | null): SitemapEntry[] {
  const host = (hostHeader || "").toLowerCase().split(":")[0].trim();
  if (host.includes("ojacampusmarketsquare.com")) {
    return ojaSquareEntries as SitemapEntry[];
  }
  return xnEntries as SitemapEntry[];
}

export async function GET(request: Request) {
  const hostHeader =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const entries = selectEntriesForHost(hostHeader);
  const xml = renderSitemapXml(entries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
