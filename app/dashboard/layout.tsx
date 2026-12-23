import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell/app-shell";
import { adminNav, userNav } from "@/lib/app-nav";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = getDb();
  const nav = user.role === "admin" ? await adminNav(db) : await userNav(db, user.id);
  return (
    <AppShell user={{ name: user.name, role: user.role }} nav={nav}>
      {children}
    </AppShell>
  );
}
