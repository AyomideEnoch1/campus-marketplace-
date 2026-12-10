import { prisma } from "@/lib/prisma";
import { HomepageCmsEditor } from "./HomepageCmsEditor";

export const dynamic = "force-dynamic";

export default async function AdminCmsHomepagePage() {
  const settings = await prisma.siteSetting.findMany();
  const settingsMap: Record<string, string> = {};
  settings.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">
          Site &amp; Page Content Management (CMS)
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Control branding, SEO, announcement bar, homepage hero &amp; section visibility, promotional banners, Shop/Vendors/Campuses/About content, and global footer links from one hub.
        </p>
      </div>

      <HomepageCmsEditor initialSettings={settingsMap} />
    </div>
  );
}
