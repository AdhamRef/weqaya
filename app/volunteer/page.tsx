import type { Metadata } from "next";
import { PageFrame } from "@/components/dashboard/frames";
import { VolunteerForm } from "@/components/volunteer/volunteer-form";
import { getCurrentUser } from "@/lib/auth";
import { wayLabel } from "@/lib/volunteer-ways";

export const metadata: Metadata = {
  alternates: { canonical: "/volunteer" },
  title: "تطوّع معنا",
  description: "ساعد بيوتًا أكثر على الحماية من الإباحية والمحتوى الضار. اختر ما تتقنه، ونتواصل معك.",
};

export default async function VolunteerPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { way } = await searchParams;
  const user = await getCurrentUser();
  return (
    <PageFrame user={user}>
      <VolunteerForm user={user ? { name: user.name, phone: user.phone } : null} first={typeof way === "string" && wayLabel(way) ? way : undefined} />
    </PageFrame>
  );
}
