import { useDiscoveryText } from "@/hooks/useDiscoveryText";
import { CheckCircle, AlertCircle, CalendarDays } from "lucide-react";
import { formatWindowDeadline, viewerTimeZone } from "@/lib/transferWindowDeadline";
import { cn } from "@/lib/utils";
import { isTransferWindowOpen } from "@/lib/transferWindow";

export default function TransferWindowBanner({ window: currentWindow, officialRecruitment = false }) {
  const dt = useDiscoveryText();
  if (officialRecruitment) return <div className="border border-border bg-secondary/30 p-3 text-sm"><p className="font-semibold">{dt("Official competition transfer rules")}</p><p className="mt-1 text-muted-foreground">{dt("Permanent transfers follow the between-season and week-six windows. Eligible free players may sign outside those windows. The server checks both clubs and the player before accepting a move.")}</p></div>;
  const isOpen = isTransferWindowOpen(currentWindow);

  return (
    <div className={cn(
      "flex items-center gap-3 border p-3",
      isOpen
        ? "bg-[#0b1c13] border-[#7cff6b]/30"
        : "bg-black/40 border-white/10"
    )}>
      <div className={cn(
        "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
        isOpen ? "bg-success/20" : "bg-muted"
      )}>
        {isOpen
          ? <CheckCircle className="w-5 h-5 text-success" />
          : <AlertCircle className="w-5 h-5 text-muted-foreground" />}
      </div>

      <div className="flex-1 min-w-0">
        <p className={cn("font-bold text-sm", isOpen ? "text-success" : "text-foreground")}> {dt("Transfer Window:")} {isOpen ? dt("OPEN") : dt("CLOSED")}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {currentWindow?.label && <span className="font-medium">{currentWindow.label} · </span>}
          {isOpen && currentWindow?.end_date
            ? dt("Open until {v0}", {v0: formatWindowDeadline(currentWindow.end_date, viewerTimeZone(), dt.language)})
            : !isOpen && currentWindow?.end_date
            ? dt("Closed {v0} — contracts accepted now will execute when the next window opens.", {v0: formatWindowDeadline(currentWindow.end_date, viewerTimeZone(), dt.language)})
            : !isOpen && currentWindow
            ? dt("Contracts accepted now will execute when the next window opens.")
            : !currentWindow
            ? dt("No transfer window has been scheduled yet.")
            : null}
        </p>
      </div>

      {!isOpen && (
        <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-1.5 border border-border shrink-0 hidden sm:flex items-center gap-1.5">
          <CalendarDays className="w-3 h-3" /> {dt("Offers queue until window opens")} </div>
      )}
    </div>
  );
}