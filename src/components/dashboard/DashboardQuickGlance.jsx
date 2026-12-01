import { Link } from "react-router-dom";
import { Bell, Coins, Mail, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { CLIP_12 } from "@/components/landing/clips";
import { useTranslation } from "@/hooks/useTranslation";

const GLANCE_SURFACE = {
  default: "bg-gradient-to-br from-[#070b14]/95 via-[#0a101c]/92 to-black/90",
  highlight: "bg-gradient-to-br from-cyan-950/75 via-[#061018]/95 to-black/90",
};

function GlanceCard({ to, icon: Icon, label, value, highlight = false }) {
  const body = (
    <div className={cn(CLIP_12, "h-full p-px")} style={{ background: highlight ? "rgba(0,212,255,.7)" : "rgba(0,212,255,.35)" }}>
      <div
        className={cn(
          CLIP_12,
          "flex min-w-0 items-center gap-3 px-4 py-3 backdrop-blur-md transition-all",
          highlight ? GLANCE_SURFACE.highlight : GLANCE_SURFACE.default,
        )}
      >
        <div className={cn(
          CLIP_12,
          "flex h-10 w-10 shrink-0 items-center justify-center bg-black/50",
          highlight ? "text-cyan-300" : "text-white/55",
        )}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/55">{label}</p>
          <p className="font-heading font-black text-xl text-white leading-none mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{value}</p>
        </div>
      </div>
    </div>
  );

  if (to) {
    return <Link to={to} className="block min-w-0">{body}</Link>;
  }
  return body;
}

function formatStc(value, language) {
  return Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(Number(value) || 0);
}

export default function DashboardQuickGlance({ glance }) {
  const { t, language } = useTranslation();
  if (!glance) return null;

  const unreadTotal = (glance.unreadInbox || 0) + (glance.unreadNotifications || 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <GlanceCard
        to="/store"
        icon={Coins}
        label={t("commonPages.dashboardGlanceStc")}
        value={formatStc(glance.stc, language)}
      />
      <GlanceCard
        to="/store"
        icon={Store}
        label={t("commonPages.dashboardGlanceCredits")}
        value={formatStc(glance.credits, language)}
      />
      <GlanceCard
        to="/inbox"
        icon={Mail}
        label={t("commonPages.dashboardGlanceInbox")}
        value={glance.unreadInbox || 0}
        highlight={(glance.unreadInbox || 0) > 0}
      />
      <GlanceCard
        to="/notifications"
        icon={Bell}
        label={t("commonPages.dashboardGlanceAlerts")}
        value={unreadTotal}
        highlight={unreadTotal > 0}
      />
    </div>
  );
}
