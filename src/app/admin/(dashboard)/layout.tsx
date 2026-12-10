import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // Enforce server-side role check
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
    redirect("/admin/login");
  }

  return (
    <AdminThemeProvider>
      {/* Collapsible Left Admin Sidebar */}
      <AdminSidebar session={session} />

      {/* Main Admin Content Area */}
      <div className="flex-1 p-3.5 sm:p-6 md:p-10 overflow-y-auto max-w-7xl min-w-0 pb-12">
        {children}
      </div>
    </AdminThemeProvider>
  );
}
