import { inboxSender, inboxNeedsResponse } from "@/lib/inboxPresentation";
import IdentityAvatar from "@/components/profile/IdentityAvatar";
import { format, isToday } from "@/lib/momentDate";
import { cn } from "@/lib/utils";
import { inboxMessageIsActioned } from "@/lib/inboxActionTypes";
import { localizeInboxMessage } from "@/lib/inboxLocalization";
import { useTranslation } from "@/hooks/useTranslation";

function isYesterdayLocal(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return (
    d.getFullYear() === y.getFullYear()
    && d.getMonth() === y.getMonth()
    && d.getDate() === y.getDate()
  );
}

function listTimestamp(dateValue, t) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterdayLocal(d)) return t("matchFlow.yesterday", "Yesterday");
  return format(d, "dd/MM/yyyy");
}

function previewText(msg) {
  const body = String(msg?.body || "").replace(/\s+/g, " ").trim();
  if (body) return body;
  return String(msg?.subject || "").trim();
}

function SenderAvatar({ msg }) {
  const sender = inboxSender(msg);
  return <IdentityAvatar src={sender.avatar} name={sender.name} className="h-12 w-12 shrink-0" />;
}

export default function InboxMessageList({ messages, selectedId, onSelect }) {
  const { t, language } = useTranslation();

  if (messages.length === 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center p-6 text-center text-white/40">
        <p className="text-sm">{t("matchFlow.noMessages")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {messages.map((msg) => {
        const isSelected = msg.id === selectedId;
        const unread = !msg.is_read;
        const needsAction = inboxNeedsResponse(msg);
        const isActioned = inboxMessageIsActioned(msg);
        const name = inboxSender(msg, language).name;
        const localized = localizeInboxMessage(msg, language);
        const preview = previewText(localized);
        const time = listTimestamp(msg.created_date, t);

        return (
          <button
            key={msg.id}
            type="button"
            onClick={() => onSelect(msg)}
            aria-current={isSelected ? "true" : undefined}
            className={cn(
              "inbox-list-row flex min-w-0 w-full items-center gap-3 px-3 py-3 text-left normal-case tracking-normal transition-colors",
              isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-200",
              unread && !isSelected && "bg-cyan-500/[0.04]"
            )}
          >
            <SenderAvatar msg={msg} t={t} />

            <div className="min-w-0 flex-1 border-b border-white/[0.06] pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cn(
                    "inbox-sender-name truncate text-[15px] leading-tight",
                    unread ? "font-semibold text-white" : "font-medium text-white/85"
                  )}
                >
                  {name}
                </span>
                <span
                  className={cn(
                    "shrink-0 text-[11px] tabular-nums",
                    unread ? "font-semibold text-blue-100" : "text-white/35"
                  )}
                >
                  {time}
                </span>
              </div>

              <div className="mt-0.5 flex items-center gap-2">
                <p
                  className={cn(
                    "inbox-list-subject min-w-0 flex-1 truncate text-[13px] leading-snug",
                    unread ? "text-white/70" : "text-white/40"
                  )}
                >
                  {localized.subject ? (
                    <>
                      <span className={unread ? "text-white/90" : "text-white/55"}>{localized.subject}</span>
                      {preview && preview !== localized.subject ? (
                        <span className="text-white/35"> — {preview}</span>
                      ) : null}
                    </>
                  ) : (
                    preview
                  )}
                </p>

                <div className="flex shrink-0 items-center gap-1.5">
                  {needsAction && (
                    <span className="h-2 w-2 rounded-full bg-blue-200" title={t("matchFlow.needsAction")} />
                  )}
                  {isActioned && (
                    <span className="text-[10px] text-blue-200/80">✓</span>
                  )}
                  {unread && (
                    <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-blue-200 px-1 text-[10px] font-bold text-[#061018]">
                      1
                    </span>
                  )}
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
