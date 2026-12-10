import { MetadataRoute } from "next";

const AI_AND_SEO_SCRAPER_BOTS = [
  "GPTBot",
  "ChatGPT-User",
  "CCBot",
  "ClaudeBot",
  "Bytespider",
  "meta-externalagent",
  "SERankingBacklinksBot",
  "Reflectionbot",
  "ElevenlabsCrawler",
  "MJ12bot",
  "SemrushBot",
  "AhrefsBot",
  "PetalBot",
  "Amazonbot",
  "DotBot",
  "BLEXBot",
  "DataForSeoBot",
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://www.xn--j-sfa590u.com";

  return {
    rules: [
      {
        userAgent: AI_AND_SEO_SCRAPER_BOTS,
        disallow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/dashboard/",
          "/api/",
          "/shop?*",
          "/cart",
          "/checkout",
          "/messages",
          "/orders",
          "/saved",
          "/wishlist",
          "/account",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
