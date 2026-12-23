import type { SupportMessage } from "@prisma/client";
import { Pill } from "@/components/app-ui/kit";
import { TOPICS } from "@/lib/message-topics";
import { cn } from "@/lib/utils";

const DAY = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo" });
const TIME = new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

/** The conversation, oldest first: theirs at the start, ours in navy at the end. */
export function MessageBubbles({ messages, seen }: { messages: SupportMessage[]; seen: boolean }) {
  return (
    <ol className="space-y-3 bg-surface-muted px-4 py-5 sm:px-6">
      {messages.map((m, i) => {
        const day = DAY.format(m.at);
        const topic = TOPICS[m.topic];
        return (
          <li key={m.id}>
            {(i === 0 || DAY.format(messages[i - 1].at) !== day) && (
              <p className="pb-3 pt-1 text-center text-sm font-bold text-ink-500">{day}</p>
            )}
            <div className={cn("flex flex-col", m.fromTeam ? "items-end" : "items-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%]",
                  m.fromTeam ? "rounded-ee-md bg-brand-500 text-white" : "rounded-es-md border border-border bg-white text-ink-800",
                )}
              >
                <span className="sr-only">{m.fromTeam ? "نحن:" : "هو:"}</span>
                {topic && (
                  <span className="mb-1.5 block">
                    <Pill tone="info" dot={false}>
                      {topic}
                    </Pill>
                  </span>
                )}
                <p className="whitespace-pre-wrap break-words leading-7">{m.text}</p>
              </div>
              <span className="mt-1 px-1 text-xs text-ink-500">
                {TIME.format(m.at)}
                {m.fromTeam && i === messages.length - 1 && (seen ? "، قرأها" : "، لم يقرأها بعد")}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
