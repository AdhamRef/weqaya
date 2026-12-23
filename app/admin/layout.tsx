import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell/app-shell";
import { adminNav } from "@/lib/app-nav";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";

/** Never rendered while building: these pages read live, private records. */
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  return (
    <AppShell user={{ name: user.name, role: user.role }} nav={await adminNav(getDb())}>
      {children}
    </AppShell>
  );
}
