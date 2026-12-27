import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DbNotice } from "@/components/admin/db-notice";
import { MessageReply } from "@/components/admin/message-reply";
import { MessageBubbles } from "@/components/admin/message-bubbles";
import { PhoneFacts } from "@/components/admin/phones";
import { greeting } from "@/components/admin/words";
import { ContactButtons, PageHeader, Panel, ReachOn } from "@/components/app-ui/kit";
import { phoneFor } from "@/lib/device-stats";
import { reachOn } from "@/lib/messages";
import { nowMs } from "@/lib/protection-status";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "محادثة" };

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const [thread, user, phones] = await Promise.all([
    db.supportThread.findUnique({ where: { id } }),
    db.user.findUnique({ where: { id }, select: { name: true, phone: true, phoneChangedAt: true } }),
    db.device.findMany({ where: { ownerId: id } }).catch(() => []),
  ]);
  if (!thread || !user) notFound();
  const sentFrom = thread.messages.findLast((m) => !m.fromTeam)?.deviceId;
  const phone = phoneFor(phones, sentFrom);
  const reach = reachOn(thread, user.phoneChangedAt);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ href: "/admin/messages", label: "الرسائل" }}
        title={
          <Link href={`/admin/users/${id}`} className="hover:underline">
            {user.name}
          </Link>
        }
        desc={<ReachOn phone={reach} account={user.phone} />}
      >
        <ContactButtons phone={reach ?? user.phone} message={greeting(user.name)} />
      </PageHeader>
      {phone && (
        <Panel className="mb-5">
          <PhoneFacts phone={phone} now={nowMs()} label={phone.deviceId === sentFrom ? "كتب من" : "موبايله"} />
        </Panel>
      )}
      <Panel flush>
        <MessageBubbles messages={thread.messages} seen={!thread.unread} />
        <MessageReply id={id} name={user.name} seenLastAtMs={thread.lastAt.getTime()} waiting={thread.waiting} />
      </Panel>
    </div>
  );
}
