import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

const CLIP_8 =
  "[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]";

const OUTCOME_STYLE = {
  win: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  draw: "bg-white/[0.06] text-white/50 border-white/10",
  loss: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

function ratingStyle(value) {
  if (value >= 8) return "bg-amber-400/90 text-black border-amber-400/50";
  if (value >= 7) return "bg-emerald-500/80 text-black border-emerald-500/40";
  if (value >= 6) return "bg-cyan-500/60 text-white border-cyan-400/40";
  return "bg-white/[0.06] text-white/45 border-white/10";
}

export default function DashboardFormStrip({ label, mode = "outcome", items = [], emptyLabel }) {
  const { t, language } = useTranslation();
  if (!items?.length) {
    return emptyLabel ? (
      <div>
        {label ? (
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/40 mb-2">{label}</p>
        ) : null}
        <p className="text-xs text-white/45">{emptyLabel}</p>
      </div>
    ) : null;
  }

  return (
    <div>
      {label ? (
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/40 mb-2">{label}</p>
      ) : null}
      <div className="flex gap-1.5 flex-wrap">
        {items.map((item, i) => {
          if (mode === "rating") {
            return (
              <span
                key={`${item}-${i}`}
                className={cn(CLIP_8, "flex h-9 w-9 items-center justify-center text-xs font-black", ratingStyle(item))}
              >
                {Number(item).toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              </span>
            );
          }

          const outcome = String(item || "draw").toLowerCase();
          const labelKey = outcome === "win" ? "Win" : outcome === "loss" ? "Loss" : "Draw";
          const letter = t(`commonPages.dashboard${labelKey}Short`);
          return (
            <span
              key={`${outcome}-${i}`}
              title={t(`commonPages.dashboard${labelKey}`)}
              className={cn(CLIP_8, "flex h-9 w-9 items-center justify-center text-xs font-black", OUTCOME_STYLE[outcome] || OUTCOME_STYLE.draw)}
            >
              {letter}
            </span>
          );
        })}
      </div>
    </div>
  );
}
