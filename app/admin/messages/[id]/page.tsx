import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DbNotice } from "@/components/admin/db-notice";
import { MessageReply } from "@/components/admin/message-reply";
import { MessageBubbles } from "@/components/admin/message-bubbles";
import { greeting } from "@/components/admin/words";
import { ContactButtons, PageHeader, Panel, PhoneText } from "@/components/app-ui/kit";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "محادثة" };

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const [thread, user] = await Promise.all([
    db.supportThread.findUnique({ where: { id } }),
    db.user.findUnique({ where: { id }, select: { name: true, phone: true } }),
  ]);
  if (!thread || !user) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ href: "/admin/messages", label: "الرسائل" }}
        title={
          <Link href={`/admin/users/${id}`} className="hover:underline">
            {user.name}
          </Link>
        }
        desc={<PhoneText phone={user.phone} />}
      >
        <ContactButtons phone={user.phone} message={greeting(user.name)} />
      </PageHeader>
      <Panel flush>
        <MessageBubbles messages={thread.messages} seen={!thread.unread} />
        <MessageReply id={id} name={user.name} seenLastAtMs={thread.lastAt.getTime()} waiting={thread.waiting} />
      </Panel>
    </div>
  );
}
