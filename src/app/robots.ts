import { MetadataRoute } from "next";
import { headers } from "next/headers";

export default function robots(): MetadataRoute.Robots {
  const headerList = headers();
  const rawHost =
    headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const host = rawHost.toLowerCase().split(":")[0].trim();

  const baseUrl = host.includes("ojacampusmarketsquare.com")
    ? "https://www.ojacampusmarketsquare.com"
    : host.includes("xn--j-sfa590u.com")
      ? "https://xn--j-sfa590u.com"
      : process.env.NEXT_PUBLIC_APP_URL || "https://xn--j-sfa590u.com";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/dashboard/", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
