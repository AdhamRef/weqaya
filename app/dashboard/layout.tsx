import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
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
    { href: "/help", label: "المساعدة" },
    ...(user.role === "admin" ? [{ href: "/admin", label: "الإدارة" }] : []),
  ];

  // The parent's children (each = one protection profile) power the header's
  // one-tap child switcher — so moving between kids never needs a round-trip.
  const db = getDb();
  const rows =
    db && user.role !== "admin"
      ? await db.assessment
          .findMany({
            where: { userId: user.id, nextDnsId: { not: null } },
            orderBy: { createdAt: "desc" },
            select: { nextDnsId: true, profileName: true, beneficiaryName: true },
          })
          .catch(() => [])
      : [];
  const switcher = rows.map((r) => ({
    label: r.beneficiaryName || r.profileName || "الحماية",
    href: `/dashboard/profiles/${r.nextDnsId}`,
  }));

  return (
    <div className="min-h-dvh bg-surface-muted">
      <AppHeader
        user={{ name: user.name, role: user.role }}
        nav={nav}
        switcher={switcher}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
