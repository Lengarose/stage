import { useProfileText } from "@/hooks/useProfileText";
import { useState } from "react";
import { stageClient } from "@/api/stageClient";
import { STADIUM_LEVELS, getStadiumLevel, getNextStadiumLevel } from "@/lib/stadiumLevels";
import { formatSTC } from "@/lib/playerValue";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import { ArrowUp, Lock } from "lucide-react";

// Revenue description helper
function revenueDesc(lvl) {
  const revenue = lvl.capacity * lvl.ticket_price_stc;
  return `${formatSTC(revenue)} per home match (${lvl.capacity.toLocaleString()} × ${lvl.ticket_price_stc} STC/ticket)`;
}

export default function StadiumUpgrade({ club, canEdit, onUpdate }) {
  const pt = useProfileText();
  const { t } = useTranslation();
  const [upgrading, setUpgrading] = useState(false);
  const [notification, setNotification] = useState(null);

  const rawLevel = club?.stadium_level || 0;
  const currentLevel = Math.min(Math.max(rawLevel, 0), STADIUM_LEVELS.length - 1);
  const current = getStadiumLevel(currentLevel);
  const next = getNextStadiumLevel(currentLevel);
  const clubStc = club?.stc || 0;
  const canAfford = next && clubStc >= next.upgrade_cost_stc;

  function showNotif(msg, type) {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  }

  async function handleUpgrade() {
    if (!next || !canAfford) return;
    setUpgrading(true);
    try {
      const res = await stageClient.functions.invoke("stadiumManagement", {
        action: "upgrade_club_stadium",
        club_id: club.id,
      });
      const updates = {
        stc: clubStc - next.upgrade_cost_stc,
        stadium_level: res?.data?.new_level ?? (currentLevel + 1),
        stadium_capacity: res?.data?.new_capacity ?? next.capacity,
      };
      onUpdate?.(updates);
      showNotif(`Stadium upgraded to ${res?.data?.name || next.name}!`, "success");
    } catch (err) {
      showNotif(err.message || "Upgrade failed", "error");
    }
    setUpgrading(false);
  }

  return (
    <div className="space-y-5">
      {notification && (
        <div className={cn("px-4 py-3 text-sm font-medium border shadow-[0_18px_50px_rgba(0,0,0,0.18)]",
          notification.type === "success"
            ? "bg-success/15 border-success/30 text-success"
            : "bg-destructive/15 border-destructive/30 text-destructive"
        )}>
          {notification.msg}
        </div>
      )}

      {/* Current Stadium */}
      <div className={cn("border p-5 shadow-[0_22px_70px_rgba(0,0,0,0.24)]", current.bg)}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl">{current.emoji}</span>
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadCurrentStadium')}</p>
            <h3 className={cn("font-heading font-black text-xl uppercase tracking-tight", current.color)}>
              {club?.stadium_name || current.name}
            </h3>
            <p className="text-xs text-muted-foreground">{current.description}</p>
          </div>
          <div className="ml-auto text-right shrink-0">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadLevelOf3')}</p>
            <p className={cn("font-black text-3xl", current.color)}>{currentLevel + 1}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/40">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadCapacity')}</p>
            <p className="font-light text-foreground text-lg">{current.capacity.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadTicketPrice')}</p>
            <p className="font-light text-success text-lg">{current.ticket_price_stc} STC</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{pt("Weekly wage cap")}</p>
            <p className="font-light text-warning text-lg">{formatSTC(current.max_wage_budget_stc)}{pt("/wk")}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{pt("Transfer cap")}</p>
            <p className="font-light text-primary text-lg">{formatSTC(current.max_transfer_budget_stc)}</p>
          </div>
          <div className="col-span-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{pt("Monthly maintenance")}</p>
            <p className="font-light text-destructive text-lg">{formatSTC(current.monthly_maintenance_stc)}</p>
          </div>
        </div>
        {/* Ticket Revenue */}
        <div className="mt-3 pt-3 border-t border-border/30 space-y-2">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">{t('commonPages.stadTicketRevenue')}</p>
          <div className="bg-success/10 border border-success/20 px-4 py-3 flex items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div>
              <p className="text-xs text-muted-foreground">{t('commonPages.stadRevenueFormula')}</p>
              <p className="text-sm font-semibold text-success">{t('commonPages.stadCapacityFormula', { capacity: current.capacity.toLocaleString(), price: current.ticket_price_stc })}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground mb-1">{t('commonPages.stadPerHomeMatch')}</p>
              <p className={cn("text-xl font-bold", current.color)}>{formatSTC(current.capacity * current.ticket_price_stc)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade section */}
      {next ? (
        <div className="bg-[#071018]/82 border border-white/10 p-5 space-y-4 shadow-[0_22px_70px_rgba(0,0,0,0.24)]">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <ArrowUp className="w-3.5 h-3.5 text-primary" /> {t('commonPages.stadNextUpgrade')}
          </p>
          <div className="flex items-center gap-4">
            <span className="text-3xl">{next.emoji}</span>
            <div className="flex-1">
              <p className={cn("font-bold text-base", next.color)}>{next.name}</p>
              <p className="text-xs text-muted-foreground">{next.description}</p>
              <div className="flex gap-4 mt-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground">{t('commonPages.stadCapacity')}: <span className="text-foreground font-medium">{next.capacity.toLocaleString()}</span></span>
                <span className="text-xs text-muted-foreground">{t('commonPages.stadRevenueMatch')}: <span className="text-success font-medium">{formatSTC(next.capacity * next.ticket_price_stc)}</span></span>
                <span className="text-xs text-muted-foreground">{pt("Wage cap:")} <span className="text-warning font-medium">{formatSTC(next.max_wage_budget_stc)}{pt("/wk")}</span></span>
                <span className="text-xs text-muted-foreground">{pt("Transfer cap:")} <span className="text-primary font-medium">{formatSTC(next.max_transfer_budget_stc)}</span></span>
                <span className="text-xs text-muted-foreground">{pt("Maintenance:")} <span className="text-destructive font-medium">{formatSTC(next.monthly_maintenance_stc)}{pt("/mo")}</span></span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-2 text-xs">
            {[
              { label: pt("Capacity"), from: current.capacity.toLocaleString(), to: next.capacity.toLocaleString(), color: 'text-foreground' },
              { label: pt("Wage cap"), from: `${formatSTC(current.max_wage_budget_stc)}/wk`, to: `${formatSTC(next.max_wage_budget_stc)}/wk`, color: 'text-warning' },
              { label: pt("Transfer cap"), from: formatSTC(current.max_transfer_budget_stc), to: formatSTC(next.max_transfer_budget_stc), color: 'text-primary' },
              { label: pt("Maintenance"), from: `${formatSTC(current.monthly_maintenance_stc)}/mo`, to: `${formatSTC(next.monthly_maintenance_stc)}/mo`, color: 'text-destructive' },
            ].map(item => (
              <div key={item.label} className="bg-secondary/50 border border-border px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
                <p className="text-muted-foreground">{item.from}</p>
                <p className={cn("font-bold", item.color)}>→ {item.to}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between bg-secondary/60 border border-white/10 px-4 py-3">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadUpgradeCost')}</p>
              <p className={cn("font-light text-xl tracking-tight", canAfford ? "text-warning" : "text-destructive")}>
                {formatSTC(next.upgrade_cost_stc)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t('commonPages.stadClubBalance')}</p>
              <p className="font-light text-foreground text-lg tracking-tight">{formatSTC(clubStc)}</p>
            </div>
          </div>

          {canEdit && (
            <Button
              onClick={handleUpgrade}
              disabled={upgrading || !canAfford}
              className={cn("w-full gap-2 font-semibold",
                canAfford
                  ? "bg-warning text-black hover:bg-warning/90"
                  : "bg-secondary text-muted-foreground cursor-not-allowed"
              )}
            >
              {upgrading
                ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                : canAfford
                ? <><ArrowUp className="w-4 h-4" /> {t('commonPages.stadUpgradeTo', { name: next.name, cost: formatSTC(next.upgrade_cost_stc) })}</>
                : <><Lock className="w-4 h-4" /> {t('commonPages.stadNeedMore', { amount: formatSTC(next.upgrade_cost_stc - clubStc) })}</>
              }
            </Button>
          )}
        </div>
      ) : (
        <div className="text-center py-6 bg-yellow-500/10 border border-yellow-500/20 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
          <span className="text-3xl">👑</span>
          <p className="font-bold text-yellow-400 mt-2">{t('commonPages.stadMaxLevel')}</p>
          <p className="text-xs text-muted-foreground mt-1">{t('commonPages.stadMaxHint')}</p>
        </div>
      )}

      {/* Full upgrade ladder */}
      <div>
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">{t('commonPages.stadUpgradePath')}</p>
        <div className="space-y-2">
          {STADIUM_LEVELS.map((lvl, i) => (
            <div key={i} className={cn(
              "flex items-center gap-3 px-3 py-2.5 border transition-all shadow-[0_10px_30px_rgba(0,0,0,0.14)]",
              i === currentLevel
                ? cn(lvl.bg, "opacity-100")
                : i < currentLevel
                ? "bg-success/5 border-success/15 opacity-70"
                : "bg-secondary/40 border-border/40 opacity-50"
            )}>
              <span className="text-base shrink-0">{lvl.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className={cn("text-xs font-bold", i <= currentLevel ? lvl.color : "text-muted-foreground")}>{lvl.name} <span className="font-normal opacity-60">{pt("Lv")} {i + 1}</span></p>
                <p className="text-[10px] text-muted-foreground">
                  {lvl.capacity.toLocaleString()} {pt("capacity ·")} {formatSTC(lvl.capacity * lvl.ticket_price_stc)}{pt("/match ·")} {formatSTC(lvl.max_wage_budget_stc)}{pt("/wk cap ·")} {formatSTC(lvl.monthly_maintenance_stc)}{pt("/mo upkeep")} </p>
              </div>
              <div className="text-right shrink-0">
                {i === 0 ? (
                  <span className="text-[10px] text-muted-foreground">{t('commonPages.stadLv1Default')}</span>
                ) : (
                  <span className={cn("text-[10px] font-medium", i <= currentLevel ? "text-success" : "text-muted-foreground")}>
                    {i <= currentLevel ? t('commonPages.stadUnlocked') : formatSTC(lvl.upgrade_cost_stc)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
