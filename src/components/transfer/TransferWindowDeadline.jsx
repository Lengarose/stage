import { useDiscoveryText } from "@/hooks/useDiscoveryText";
import { Clock3 } from 'lucide-react';
import { formatWindowDeadline, TRANSFER_WINDOW_TIME_ZONES, viewerTimeZone } from '@/lib/transferWindowDeadline';
export default function TransferWindowDeadline({ window: transferWindow, windowOpen }) {
  const dt = useDiscoveryText();
  if (!windowOpen || !transferWindow) return null;
  const localZone=viewerTimeZone();
  const local=formatWindowDeadline(transferWindow.end_date,localZone,dt.language);
  const referenceZone=transferWindow.timezone||'Europe/Brussels';
  return <section className="tr-window-deadline" aria-label={dt("Global transfer-window deadline")}>
    <div className="tr-deadline-main"><Clock3 size={20}/><div><p className="tr-kicker">{dt("TRANSFER WINDOW CLOSES")}</p>{local?<><strong><time dateTime={transferWindow.end_date}>{local}</time></strong><p>{dt("Your local time ·")} {localZone}</p></>:<><strong>{dt("No closing time set")}</strong><p>{dt("This window stays open until Admin closes it.")}</p></>}</div></div>
    {local&&<><div className="tr-deadline-reference"><span>{dt("Window reference ·")} {referenceZone}</span><strong>{formatWindowDeadline(transferWindow.end_date,referenceZone,dt.language)}</strong><p>{dt("One global deadline. The window closes everywhere at the same moment.")}</p></div><details className="tr-deadline-zones"><summary>{dt("Other time zones")}</summary><dl>{TRANSFER_WINDOW_TIME_ZONES.map(([label,zone])=><div key={zone}><dt>{dt(label)}<small>{zone}</small></dt><dd>{formatWindowDeadline(transferWindow.end_date,zone,dt.language)}</dd></div>)}</dl></details></>}
  </section>;
}
