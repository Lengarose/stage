import { useGameDayText } from "@/hooks/useGameDayText";
import { cn } from "@/lib/utils";
import { parseISO, isValid } from "@/lib/momentDate";
import {gameDayStatus} from "@/lib/gameDayWorkspace";
import { Radio, MessageSquare } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { getMatchSideNames } from "@/lib/gameDayPresentation";
import MatchupBackdrop from "@/components/schedule/MatchupBackdrop";
import GameDayCrest from "./GameDayCrest";
import {CALENDAR_CATEGORIES} from '@/lib/scheduleCalendar';

function parseDate(d) {
  if (!d) return null;
  const p = typeof d === "string" ? parseISO(d) : new Date(d);
  return isValid(p) ? p : null;
}

export default function GameDayCard({ game, selected, onClick, myClub, _myPlayer, tournament, glass = false, unreadCount = 0 }) {
  const gt = useGameDayText();
  const { t } = useTranslation();
  const date = parseDate(game.scheduled_date);
  const status = gameDayStatus(game);
  const { home, away, isClub } = getMatchSideNames(game, t("matchFlow.tbd"));
  const isMyClubInvolved = myClub && (game.home_club_id === myClub.id || game.away_club_id === myClub.id);
  const homeLogo = game.home_avatar_url || (isClub && myClub && game.home_club_id === myClub.id ? myClub.logo_url : null);
  const awayLogo = game.away_avatar_url || (isClub && myClub && game.away_club_id === myClub.id ? myClub.logo_url : null);

  function deriveCompetition(match, tournament) {
    if (!match.tournament_id || match.tournament_id === "ranked") return t("matchFlow.rankedMatch");
    if (!tournament) return t("matchFlow.tournament");
    if (tournament.type === "knockout") return `${tournament.name} · ${t("matchFlow.knockout")}`;
    if (tournament.type === "league") return `${tournament.name} · ${t("matchFlow.leagueFormat")}`;
    if (tournament.type === "group_stage") return `${tournament.name} · ${t("matchFlow.groupStage")}`;
    if (tournament.type === "swiss" || tournament.type === "swiss_ucl") return `${tournament.name} · ${t("matchFlow.swiss")}`;
    if (tournament.type === "double_elimination") return `${tournament.name} · ${t("matchFlow.doubleElim")}`;
    return tournament.name || t("matchFlow.tournament");
  }
  const competition = game.competition_name || game.competition_context || deriveCompetition(game, tournament);
  const live = status === "Live";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      style={{borderInlineStart:`${selected?4:2}px solid ${CALENDAR_CATEGORIES[game.category]?.color||'#67e8f9'}`}}
      className={cn(
        "gd-match-card relative flex w-full min-w-0 max-w-none shrink-0 items-center gap-3 border px-4 py-2.5 text-left transition-all",
        glass
          ? selected
            ? "border-[#f8fbff] bg-black/70 shadow-[0_0_24px_rgba(238,243,251,0.24)] backdrop-blur-md"
            : "border-white/20 bg-black/58 backdrop-blur-md hover:border-[#f8fbff]/55 hover:bg-black/65"
          : selected
            ? "border-[#f8fbff] bg-gradient-to-r from-white/22 via-[#18202b] to-black shadow-[0_0_24px_rgba(238,243,251,0.24)]"
            : "border-white/12 bg-gradient-to-r from-[#151b25]/76 via-black/45 to-[#101723]/80 hover:border-[#f8fbff]/55 hover:bg-white/10",
      )}
    >
      {!glass && <MatchupBackdrop event={{homeAvatarUrl:homeLogo,awayAvatarUrl:awayLogo}}/>}
      <div className="flex items-center -space-x-2">
        <GameDayCrest name={home} imageUrl={homeLogo} size="sm" />
        <GameDayCrest name={away} imageUrl={awayLogo} size="sm" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-sm font-black uppercase tracking-wide text-white">
          {home} <span className="text-[#f8fbff]">vs</span> {away}
        </p>
        <p className={cn(
          "mt-0.5 truncate text-[10px] uppercase tracking-[0.16em]",
          glass ? "text-white/90" : "text-white/45",
        )}>
          {date ? `${gt.date(date, {weekday:"short",hour:"2-digit",minute:"2-digit"})} · ` : ""}
          {gt(status)}
        </p>
        <p className="mt-0.5 truncate text-[10px] text-white/55" title={competition}>{competition}{game.matchday?` · ${gt("Matchday {number}", {number:game.matchday})}`:game.round?` · ${gt("Round {number}", {number:game.round})}`:''}{game.leg?` · ${gt("Leg {number}", {number:game.leg})}`:''}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {live || game.home_stream_url || game.away_stream_url ? (
          <Radio className="h-3 w-3 text-[#8eeeff] motion-safe:animate-pulse" />
        ) : null}
        {unreadCount > 0 && <span aria-label={gt("{count} unread chat messages", {count:unreadCount})} className="inline-flex items-center gap-1 bg-cyan-300 px-2 py-1 text-xs font-bold text-black"><MessageSquare size={12}/>{unreadCount}</span>}
        {isMyClubInvolved ? (
          <span className="text-[8px] font-black uppercase tracking-widest text-[#f8fbff]">{t("matchFlow.yourClub")}</span>
        ) : null}
      </div>
    </button>
  );
}
