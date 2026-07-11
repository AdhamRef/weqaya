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
    { href: "/admin/users", label: "المستخدمون" },
    { href: "/admin/profiles", label: "ملفات الحماية" },
    { href: "/admin/requests", label: "طلبات المساعدة" },
    { href: "/admin/beneficiaries", label: "المستفيدون" },
    { href: "/dashboard", label: "حسابي" },
  ];

  return (
    <div className="min-h-dvh bg-surface-muted">
      <AppHeader user={{ name: user.name, role: user.role }} nav={nav} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
