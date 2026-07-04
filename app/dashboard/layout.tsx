import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppHeader } from "@/components/app-shell/app-header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const nav = [
    { href: "/dashboard", label: "حسابي" },
    { href: "/start", label: "حماية جديدة" },
    ...(user.role === "admin" ? [{ href: "/admin", label: "الإدارة" }] : []),
  ];

  return (
    <div className="min-h-dvh bg-surface-muted">
      <AppHeader user={{ name: user.name, role: user.role }} nav={nav} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
