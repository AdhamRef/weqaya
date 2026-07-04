import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppHeader } from "@/components/app-shell/app-header";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const nav = [
    { href: "/admin", label: "نظرة عامة" },
    { href: "/admin/requests", label: "طلبات المساعدة" },
    { href: "/admin/beneficiaries", label: "المستفيدون" },
    { href: "/admin/providers", label: "المزودات" },
    { href: "/dashboard", label: "لوحتي" },
  ];

  return (
    <div className="min-h-dvh bg-surface-muted">
      <AppHeader user={{ name: user.name, role: user.role }} nav={nav} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
