import { useGameDayText } from "@/hooks/useGameDayText";
import {gameDayStatus, gameDayNextStep, gameDayCompetitionHref} from "@/lib/gameDayWorkspace";
import {resolveTournamentRules} from "@/lib/tournamentRuleTemplates";
import MatchSquad from "./MatchSquad";
import OfficialReschedulePanel from './OfficialReschedulePanel';
import { useState, useEffect, useRef } from "react";
import { stageClient } from "@/api/stageClient";
import { processMatchRevenue, processSoloMatchRevenue } from "@/lib/matchRevenue";
import { parseISO, isValid, differenceInMinutes } from "@/lib/momentDate";
import { Target, Zap, MessageSquare, Play, Flag, Clock, CheckCircle2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import OfficialMatchPreparation from "@/components/club/OfficialMatchPreparation";
import GameDayMatchChat from "./GameDayMatchChat";
import OfficialResultPolicyNotice from './OfficialResultPolicyNotice';
import {penaltyOutcome} from '@/lib/penaltyOutcome';
import GameDayKickoffArena from "./GameDayKickoffArena";
import StreamLinkSection from "./StreamLinkSection";
import WagerPanel from "./WagerPanel";
import GameDayFixtureActions from "./GameDayFixtureActions";
import { cn } from "@/lib/utils";
import { useChatNotifications } from "@/lib/ChatNotificationsContext";
import { useTranslation } from "@/hooks/useTranslation";
import { getResultSubmissionControls, getKickoffControls, isClubGameDayMatch, pendingFixtureScore } from "@/lib/gameDayResultFlow";
import { getMatchSideNames } from "@/lib/gameDayPresentation";
import { sameRecordId } from "@/lib/gameDayRealtime";
import { useGameDayMatchRealtime } from "@/lib/useGameDayMatchRealtime";
import { getGameDayTileBackgroundStyle, hasCustomGameDayTileBackground, gameDayMutedOnBg } from "./GameDayTileBackgroundDialog";

function parseDate(d) {
  if (!d) return null;
  const p = typeof d === "string" ? parseISO(d) : new Date(d);
  return isValid(p) ? p : null;
}

/** MySQL JSON/TEXT goal columns may arrive as a JSON string — never call .map on raw value. */
function asJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === "") return [];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export default function GameDayDetail({
  game: initialGame,
  myClub,
  myPlayer,
  user,
  onGameUpdate,
  opsOpen = false,
  chatOpen = false,
  onOpsOpenChange,
  onChatOpenChange,
  accent = "#4d8dff",
  matchDetailsBackgroundConfig,
  onOpenTileBackgroundDialog,
  onOpenReport,
}) {
  const gt = useGameDayText();
  const { t } = useTranslation();
  const [game, setGame] = useState(initialGame);
  const [rulesOpen, setRulesOpen] = useState(false);
  const workspaceRef = useRef(null);
  const [tournament, setTournament] = useState(null);
  const [stats, setStats] = useState([]);
  const [preparationState, setPreparationState] = useState(null);
  const [kickoffLoading, setKickoffLoading] = useState(false);
  const [kickoffError, setKickoffError]     = useState("");
  const [showResultForm, setShowResultForm] = useState(false);
  const selectedId=useRef(initialGame.id);
  selectedId.current=initialGame.id;
  async function openResultForm(readOnly=false){
    try {
      const fresh=await stageClient.entities.Match.get(game.id);
      if(selectedId.current!==game.id)return;
      setShowResultForm(!readOnly);
      onOpenReport?.({game:{...game,...fresh},allowEitherInitial,resultPolicy:preparationState?.result_policy,myClub,myPlayer,isHomeTeam:game.home_club_id?String(game.home_club_id)===String(myClub?.id):String(game.home_player_id)===String(myPlayer?.id),readOnly,stats,onSubmitted:handleResultSubmitted,onClose:()=>setShowResultForm(false)});
    } catch(e) {setKickoffError(e.message || 'Unable to open the match report.');}
  }
  const [crests, setCrests] = useState({ home: null, away: null });

  // Update game when parent passes new data
  useEffect(() => { setGame(initialGame); }, [initialGame]);

  // Unread badge on the Chat tab trigger. Reads off the global chat
  // notifications provider; falls back to 0 when no provider is mounted.
  const { getUnreadCount, registerChannel } = useChatNotifications();
  const chatUnread = game?.id ? getUnreadCount(game.id) : 0;

  useEffect(() => {
    if (game?.id) registerChannel(game.id);
  }, [game?.id, registerChannel]);

  const isClubMatchEarly = isClubGameDayMatch(game);

  useEffect(() => {
    if (!game?.id) return;
    let cancelled=false;
    setStats([]);setTournament(null);
    async function load() {
      if (game.tournament_id && game.tournament_id !== "ranked") {
        const tournaments = await stageClient.entities.Tournament.filter({ id: game.tournament_id });
        if (!cancelled && tournaments.length > 0) setTournament(tournaments[0]);
      }
      const matchStats = await stageClient.entities.MatchPlayerStat.filter({ match_id: game.id });
      if(!cancelled)setStats(matchStats || []);
    }
    load().catch(()=>{});
    return ()=>{cancelled=true;};
  }, [game?.id, game?.tournament_id]);

  useEffect(() => {
    if (!game?.id) return undefined;
    let cancelled = false;

    async function loadCrests() {
      if (isClubMatchEarly) {
        const [homeClub, awayClub] = await Promise.all([
          game.home_club_id && stageClient.entities.Club?.get
            ? stageClient.entities.Club.get(game.home_club_id).catch(() => null)
            : Promise.resolve(null),
          game.away_club_id && stageClient.entities.Club?.get
            ? stageClient.entities.Club.get(game.away_club_id).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setCrests({
          home: homeClub?.logo_url || (myClub && String(myClub.id) === String(game.home_club_id) ? myClub.logo_url : null) || null,
          away: awayClub?.logo_url || (myClub && String(myClub.id) === String(game.away_club_id) ? myClub.logo_url : null) || null,
        });
        return;
      }

      const [homePlayer, awayPlayer] = await Promise.all([
        game.home_player_id && stageClient.entities.Player?.get
          ? stageClient.entities.Player.get(game.home_player_id).catch(() => null)
          : Promise.resolve(null),
        game.away_player_id && stageClient.entities.Player?.get
          ? stageClient.entities.Player.get(game.away_player_id).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (cancelled) return;
      setCrests({
        home: homePlayer?.avatar_url || (myPlayer && String(myPlayer.id) === String(game.home_player_id) ? myPlayer.avatar_url : null) || null,
        away: awayPlayer?.avatar_url || (myPlayer && String(myPlayer.id) === String(game.away_player_id) ? myPlayer.avatar_url : null) || null,
      });
    }

    loadCrests();
    return () => { cancelled = true; };
  }, [
    game?.id,
    game?.home_club_id,
    game?.away_club_id,
    game?.home_player_id,
    game?.away_player_id,
    isClubMatchEarly,
    myClub,
    myPlayer,
  ]);

  useGameDayMatchRealtime({
    matchId: game?.id,
    reloadMatch: async (id) => stageClient.entities.Match.get(id).catch(() => null),
    onMatch: (fresh) => {
      if (fresh?.deleted) return;
      setGame((prev) => (prev?.id && sameRecordId(prev.id, fresh.id) ? { ...prev, ...fresh } : fresh));
      onGameUpdate?.(fresh);
    },
  });

  if (!game?.id) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center text-sm text-muted-foreground">
        {t("matchFlow.matchNotFound")}
      </div>
    );
  }

  const date = parseDate(game.scheduled_date);
  const now = new Date();
  const minutesUntilMatch = date ? differenceInMinutes(date, now) : null;

  const isLive = game.status === "in_progress";
  const isCompleted = game.status === "completed";
  const isDisputed = game.status === "disputed";
  const isClubMatch = isClubGameDayMatch(game);
  const isSoloMatch = game.mode === "solo" || (!isClubMatch && Boolean(game.home_player_id));

  // Am I a participant in this match?
  const isMyMatch = isClubMatch
    ? myClub && (String(game.home_club_id) === String(myClub.id) || String(game.away_club_id) === String(myClub.id))
    : myPlayer && (String(game.home_player_id) === String(myPlayer.id) || String(game.away_player_id) === String(myPlayer.id));

  // Only home team/player can Kickoff and Full Time
  const amIHomeTeam = isClubMatch
    ? myClub && String(game.home_club_id) === String(myClub.id)
    : myPlayer && String(game.home_player_id) === String(myPlayer.id);
  const allowEitherInitial = preparationState?.official === true && preparationState?.match_id === game.id && preparationState?.allow_either_initial_result === true;
  const resultControls = getResultSubmissionControls({ game, isLive, showResultForm, amIHomeTeam, allowEitherInitial });

  const { home, away } = getMatchSideNames(game, t("matchFlow.tbd"));
  const updateResultLabel = t("matchFlow.updateResult") === "matchFlow.updateResult"
    ? "Update Result"
    : t("matchFlow.updateResult");

  // Phase 2 — seats no longer gate kickoff.
  const kickoffControls = getKickoffControls({
    game,
    isMyMatch,
    amIHomeTeam,
    isLive,
    showResultForm,
    minutesUntilMatch,
  });

  async function handleKickoff() {
    setKickoffError("");
    setKickoffLoading(true);
    try {
      const res = await stageClient.functions.invoke("matchKickoff", {
        match_id: game.id,
        action: "kickoff",
      });
      if (res?.data?.success) {
        const updated = { ...game, status: "in_progress" };
        setGame(updated);
        if (onGameUpdate) onGameUpdate(updated);
      }
    } catch (err) {
      setKickoffError(err?.message || t("matchFlow.actionFailed"));
    } finally {
      setKickoffLoading(false);
    }
  }

  async function handleResultSubmitted(status, homeScore, awayScore) {
    setShowResultForm(false);

    const waiting = status === "waiting" || status === "awaiting_home_review";
    const optimistic = waiting
      ? {
          result_state: status === "awaiting_home_review" ? "AWAITING_HOME_REVIEW" : "AWAITING_AWAY_CONFIRMATION",
          result_home_submitted: 1,
          home_submission: {
            home_score: homeScore,
            away_score: awayScore,
            own_score: amIHomeTeam ? homeScore : awayScore,
            opponent_score: amIHomeTeam ? awayScore : homeScore,
          },
        }
      : {};

    // Always reload from server — captures submission flags, goal events, scores
    const fresh = await stageClient.entities.Match.filter({ id: game.id }, null, 1).catch(() => null);
    let updated = fresh?.[0] ? { ...game, ...optimistic, ...fresh[0] } : {
      ...game,
      ...optimistic,
      status: status === "disputed" ? "disputed" : status === "completed" ? "completed" : game.status,
      ...(status === "completed" && homeScore != null ? { home_score: homeScore, away_score: awayScore } : {}),
    };

    setGame(previous=>sameRecordId(previous?.id,updated.id)?updated:previous);
    if (onGameUpdate) onGameUpdate(updated);

    if (status === "completed") {
      processMatchRevenue(updated);
      processSoloMatchRevenue(updated);
      stageClient.functions.invoke("shirtSales", { action: "generate_for_match", match_id: updated.id }).catch(() => {});
    }
  }

  const statusLabel = gameDayStatus(game);
  const nextStep = gameDayNextStep({game, result: resultControls, preparation: preparationState, clubMatch: isClubMatch, home: amIHomeTeam});
  const rules = tournament ? resolveTournamentRules(tournament) : null;
  const competitionHref = gameDayCompetitionHref(game);
  function goToStep(target) {
    const section = workspaceRef.current?.querySelector(`[data-step="${target}"]`);
    section?.scrollIntoView({behavior:"smooth", block:"center"});
    const button = section?.matches("button") ? section : section?.querySelector("button");
    if (target === "squad" && button?.getAttribute("aria-expanded") === "false") button.click();
    button?.focus({preventScroll:true});
  }
  const competitionLabel = game.competition_context
    || tournament?.name
    || (game.tournament_id === "ranked" ? t("matchFlow.rankedMatch") : t("matchFlow.matchDetails"));
  const homeYou = isClubMatch
    ? Boolean(myClub && String(game.home_club_id) === String(myClub.id))
    : Boolean(myPlayer && String(game.home_player_id) === String(myPlayer.id));
  const awayYou = isClubMatch
    ? Boolean(myClub && String(game.away_club_id) === String(myClub.id))
    : Boolean(myPlayer && String(game.away_player_id) === String(myPlayer.id));

  const allGoalEvents = [
    ...asJsonArray(game.home_goal_events).map((ev) => ({ ...ev, teamName: home })),
    ...asJsonArray(game.away_goal_events).map((ev) => ({ ...ev, teamName: away })),
  ].sort((a, b) => (Number(a.minute) || 0) - (Number(b.minute) || 0));
  const hasGoalTimeline = allGoalEvents.length > 0;

  const pendingScore = pendingFixtureScore(game);
  const showKickoffDock = isMyMatch && !isCompleted && !isDisputed
    && (kickoffControls.showHomeKickoff || kickoffControls.showAwayWaiting);
  const showResultDock = isMyMatch && !isCompleted && !isDisputed && ["Live", "Awaiting confirmation"].includes(statusLabel) && (
    resultControls.showHomeSubmit
    || resultControls.showAwayWaitingForHome
    || resultControls.showAwaySubmit
    || resultControls.showConfirmResult
    || resultControls.showHomeWaitingForAway
    || resultControls.showAmendResult
    || resultControls.showAwaySubmittedWaitingForHome
    || resultControls.showHomeReview
    || showResultForm
  );
  const matchDetailsBackgroundStyle = getGameDayTileBackgroundStyle(matchDetailsBackgroundConfig);
  const hasMatchDetailsBg = hasCustomGameDayTileBackground(matchDetailsBackgroundConfig);
  return (
    <div ref={workspaceRef} className="min-w-0 w-full space-y-5">
      {isMyMatch && <section aria-label={gt("Your next step")} className="border border-white/20 bg-black/50 p-4"><p className="font-heading text-lg uppercase text-white">{gt(statusLabel)}</p><p role="status" className="mt-1 text-sm text-white/70">{gt(nextStep.text)}</p>{nextStep.target && <button type="button" className="mt-3 min-h-11 border border-white/30 px-4 text-sm text-white hover:bg-white/10" onClick={()=>nextStep.target === "report" ? openResultForm(true) : nextStep.target === "result" ? openResultForm() : goToStep(nextStep.target)}>{gt(nextStep.label)} →</button>}</section>}
      <GameDayKickoffArena
        homeName={home}
        awayName={away}
        homeLogo={crests.home}
        awayLogo={crests.away}
        homeYou={homeYou}
        awayYou={awayYou}
        homeLabel={t("matchFlow.home")}
        awayLabel={t("matchFlow.away")}
        date={date}
        status={game.status}
        statusLabel={statusLabel}
        scorePending={statusLabel === "Awaiting confirmation"}
        competitionLabel={competitionLabel}
        homeScore={pendingScore.home}
        awayScore={pendingScore.away}
        wagerStc={game.wager_stc}
        wagerLocked={Boolean(game.wager_home_locked && game.wager_away_locked)}
        backgroundStyle={matchDetailsBackgroundStyle}
        onChangeBackground={() => onOpenTileBackgroundDialog?.({ tileKey: "match_details", title: "Match Details" })}
      >
      </GameDayKickoffArena>
      {penaltyOutcome(game, undefined, gt.language)&&<p className="px-4 text-sm text-cyan-200">{penaltyOutcome(game, undefined, gt.language)}</p>}
      {competitionHref&&<a href={competitionHref} className="inline-flex min-h-11 items-center px-4 text-sm text-cyan-300">{gt("View competition")}</a>}
      {isCompleted&&!isMyMatch&&<button data-step="report" type="button" onClick={()=>openResultForm(true)} className="min-h-11 border border-white/15 px-4 text-sm text-cyan-300">{gt("View Match Report")}</button>}
      {isClubMatch && isMyMatch && !isCompleted && ['scheduled', 'confirmed', 'in_progress'].includes(game.status) && <div data-step="squad" className="px-4">
        <MatchSquad clubId={myClub.id} matchId={game.id} />
        <OfficialMatchPreparation key={`${myClub.id}:${game.id}:${game.confirmed_date || game.scheduled_date}`} clubId={myClub.id} fixtureId={game.id} onState={setPreparationState} onChanged={async () => {}} hideForbidden />
      </div>}
      <section data-step="kickoff" className="px-4" aria-label={gt("Kickoff actions")}>
        {showKickoffDock ? (
          <div className="space-y-2">
            {isSoloMatch && (
              <p className={cn("text-center text-[10px] font-semibold uppercase tracking-[0.22em]", hasMatchDetailsBg ? gameDayMutedOnBg : "text-white/55")}>
                {t("matchFlow.youArePlayer", { side: amIHomeTeam ? t("matchFlow.home") : t("matchFlow.away") })}
              </p>
            )}
            {kickoffControls.showHomeKickoff && (
              <div className="space-y-2">
                {kickoffControls.tooEarly && (
                  <div className="flex items-center gap-2 rounded-sm border border-white/15 bg-black/65 px-3 py-2 text-xs text-white backdrop-blur-sm">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#f8fbff]" />
                    {t("matchFlow.kickoffAvailable")}
                  </div>
                )}
                <Button
                  onClick={handleKickoff}
                  disabled={kickoffLoading || !kickoffControls.canPressKickoff || preparationState?.unavailable || (preparationState?.official && (!preparationState.can_kickoff || !preparationState.ready_at || !preparationState.opponent_ready || preparationState.eligible === false))}
                  className="gd-kickoff h-12 gap-2 rounded-none px-8 font-heading text-lg uppercase tracking-wide hover:brightness-110 disabled:opacity-40"
                >
                  {kickoffLoading
                    ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                    : <><Play className="h-5 w-5 fill-current" /> {t("matchFlow.kickoff")}</>
                  }
                </Button>
                {kickoffError && (
                  <p className="text-center text-[11px] text-destructive">{gt(kickoffError)}</p>
                )}
              </div>
            )}
            {kickoffControls.showAwayWaiting && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-sm border border-white/15 bg-black/65 px-3 py-2 text-xs text-white backdrop-blur-sm">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#00e5ff]" />
                  {t("matchFlow.waitingHomeKickoff")}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      <button type="button" onClick={()=>setRulesOpen(true)} className="min-h-11 px-4 text-sm text-white hover:text-cyan-200">{gt("Match rules & result conditions →")}</button>
      <Dialog open={rulesOpen} onOpenChange={setRulesOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto rounded-none"><DialogHeader><DialogTitle>{gt("Match rules & result conditions")}</DialogTitle></DialogHeader>
      <OfficialResultPolicyNotice game={game} policy={preparationState?.result_policy}/>
      {rules && <><p className="whitespace-pre-wrap text-sm">{rules.body}</p>{rules.rulesFileUrl && <a href={rules.rulesFileUrl} target="_blank" rel="noreferrer" className="text-cyan-300">{gt("Open rules file")}</a>}</>}
      {!rules && <p className="text-sm">{competitionHref ? gt("Check the competition’s published edition rules for squad, scheduling and match requirements.") : gt("For arranged matches, review the agreed playing time and any wager terms before kickoff. Report the score after full time and use the result review to respond to your opponent.")}</p>}
      {competitionHref && <a href={competitionHref} className="text-cyan-300">{gt("Open competition rules and details →")}</a>}
      </DialogContent></Dialog>
      {isMyMatch && preparationState?.official && preparationState.match_id===game.id && myClub?.id && ['scheduled','confirmed'].includes(game.status) && <OfficialReschedulePanel key={`${game.id}:${myClub.id}`} game={game} clubId={myClub.id} onGameUpdate={onGameUpdate} />}
      {showResultDock && nextStep.target !== "result" && (
        <section data-step="result" className="border-t border-[#d8dee8]/15 bg-black/45 px-4 py-4 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-3">
            {resultControls.showHomeSubmit && (
              <button
                type="button"
                onClick={() => openResultForm()}
                title={gt("Final whistle: report the result")}
                className="inline-flex min-h-11 items-center gap-2 px-2 font-heading text-sm font-bold uppercase tracking-normal text-cyan-300 transition hover:text-cyan-100 hover:drop-shadow-[0_0_6px_rgba(103,232,249,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <Flag className="h-4 w-4" />{" "}{gt("Report Result")}</button>
            )}
            {resultControls.showAwayWaitingForHome && (
              <div className="flex items-center gap-2 rounded-sm border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {t("matchFlow.waitingHomeFullTime")}
              </div>
            )}
            {resultControls.showAwaySubmit && (
              <Button
                onClick={() => openResultForm()}
                variant="outline"
                className="h-12 w-full gap-2 rounded-sm border-[#f8fbff] font-heading text-sm font-black uppercase tracking-[0.18em] text-[#dbe4ef] hover:text-white"
              >
                <Flag className="h-4 w-4" /> {t("matchFlow.submitMyResult")}
              </Button>
            )}
            {resultControls.showConfirmResult && (
              <Button
                onClick={() => openResultForm()}
                variant="outline"
                className="h-12 w-full gap-2 rounded-sm border-[#f8fbff] font-heading text-sm font-black uppercase tracking-[0.18em] text-[#dbe4ef] hover:text-white"
              >
                <Flag className="h-4 w-4" /> {t("matchFlow.confirmResult")}
              </Button>
            )}
            {resultControls.showHomeReview && (
              <Button
                onClick={() => openResultForm()}
                className="h-12 w-full gap-2 rounded-sm bg-warning font-heading text-sm font-black uppercase tracking-[0.18em] text-black"
              >
                <Flag className="h-4 w-4" /> {t("matchFlow.reviewCorrection")}
              </Button>
            )}
            {resultControls.showHomeWaitingForAway && !showResultForm && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-sm border border-[#8eeeff]/30 bg-[#8eeeff]/10 px-3 py-2 text-xs text-[#8eeeff]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {t("matchFlow.resultWaitingAway")}
                </div>
                {resultControls.showAmendResult ? (
                  <Button
                    type="button"
                    onClick={() => openResultForm()}
                    variant="outline"
                    className="h-11 w-full gap-2 rounded-sm border-[#f8fbff]/50 font-heading text-xs font-black uppercase tracking-[0.18em] text-[#dbe4ef] hover:text-white"
                  >
                    <Flag className="h-4 w-4" /> {updateResultLabel}
                  </Button>
                ) : null}
              </div>
            )}
            {resultControls.showAwaySubmittedWaitingForHome && (
              <div className="flex items-center gap-2 rounded-sm border border-[#8eeeff]/30 bg-[#8eeeff]/10 px-3 py-2 text-xs text-[#8eeeff]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {t("matchFlow.resultWaitingHome")}
              </div>
            )}
          </div>
        </section>
      )}

      {isDisputed && isMyMatch && (
        <div className="border-b border-destructive/30 bg-destructive/10 px-5 py-3">
          <p className="text-xs font-semibold text-destructive">{t("matchFlow.resultDisputed")}</p>
        </div>
      )}

      <Dialog open={opsOpen} onOpenChange={onOpsOpenChange}>
        <DialogContent style={{"--gd-accent":accent}} className="gd-action-modal gd-stream-modal landing-v2 max-h-[90dvh] w-[calc(100%-24px)] max-w-2xl overflow-y-auto rounded-none border border-white/20 bg-[#08111e] p-0 text-white">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle className="font-heading text-sm font-black uppercase tracking-[0.18em] text-[#00e5ff]">
              {t("matchFlow.liveStream")}
            </DialogTitle>
          </DialogHeader>
          <p className="gd-modal-intro px-5">{gt("Broadcast your match. Share your channel with your opponent and spectators in The Stands.")}</p>
          <StreamLinkSection
            game={game}
            isMyMatch={isMyMatch}
            amIHomeTeam={amIHomeTeam}
            isCompleted={isCompleted}
            myPlayer={myPlayer}
            onGameUpdate={(updated) => {
              setGame(updated);
              if (onGameUpdate) onGameUpdate(updated);
            }}
          />

          {isCompleted && isClubMatch && Number(game.home_ticket_revenue || 0) > 0 && (
            <div className="mx-5 mb-3 rounded-sm border border-success/25 bg-success/5 px-4 py-3">
              <div className="mb-2 flex items-center gap-2">
                <Ticket className="h-4 w-4 shrink-0 text-success" />
                <span className="text-sm font-bold text-foreground">{t("matchFlow.gateReceipts")}</span>
                <span className="ml-auto text-sm font-black text-success">
                  +{Number(game.home_ticket_revenue).toLocaleString(gt.language)} STC
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-sm bg-black/15 px-2 py-1.5">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{t("matchFlow.attendance")}</p>
                  <p className="text-xs font-bold text-foreground">{Number(game.home_ticket_attendance || 0).toLocaleString(gt.language)}</p>
                </div>
                <div className="rounded-sm bg-black/15 px-2 py-1.5">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{t("matchFlow.capacity")}</p>
                  <p className="text-xs font-bold text-foreground">{Number(game.home_ticket_capacity || 0).toLocaleString(gt.language)}</p>
                </div>
                <div className="rounded-sm bg-black/15 px-2 py-1.5">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{t("matchFlow.full")}</p>
                  <p className={cn("text-xs font-bold", Number(game.home_ticket_pct || 0) >= 80 ? "text-success" : Number(game.home_ticket_pct || 0) >= 50 ? "text-warning" : "text-muted-foreground")}>
                    {game.home_ticket_pct || 0}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {game.wager_stc > 0 && (
            <WagerPanel
              game={game}
              myPlayer={myPlayer}
              myClub={myClub}
              isMyMatch={isMyMatch}
              amIHomeTeam={amIHomeTeam}
              onGameUpdate={(updated) => {
                setGame(updated);
                if (onGameUpdate) onGameUpdate(updated);
              }}
            />
          )}

          <GameDayFixtureActions
            game={game}
            user={user}
            myPlayer={myPlayer}
            myClub={myClub}
            isMyMatch={isMyMatch}
            onGameUpdate={(updated) => {
              setGame(updated);
              if (onGameUpdate) onGameUpdate(updated);
            }}
          />

        </DialogContent>
      </Dialog>

      <Dialog open={chatOpen} onOpenChange={onChatOpenChange}>
        <DialogContent style={{"--gd-accent":accent}} className="gd-chat-modal flex max-h-[85dvh] w-[calc(100%-24px)] max-w-xl flex-col overflow-hidden rounded-none border-[#d8dee8]/20 bg-[#08111e] p-0 text-white">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle className="font-heading text-sm font-black uppercase tracking-[0.18em] text-[#f8fbff]">
              {t("matchFlow.chat")}
            </DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isMyMatch ? (
              <Tabs
                key={game.id}
                defaultValue="chat"
                className="border-0"
              >
                <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b border-white/10 bg-black/30 p-0">
                  <TabsTrigger value="chat" className="rounded-none font-heading text-[11px] uppercase tracking-[0.16em] data-[state=active]:drop-shadow-[0_0_8px_#9bd6ff80] data-[state=active]:text-[#f8fbff] flex items-center gap-1.5 whitespace-nowrap">
                    <MessageSquare className="w-3.5 h-3.5" /> {t("matchFlow.chat")}
                    {chatUnread > 0 && (
                      <span
                        aria-label={t("matchFlow.unreadChat", { count: chatUnread })}
                        className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold leading-none"
                      >
                        {chatUnread > 99 ? "99+" : chatUnread}
                      </span>
                    )}
                  </TabsTrigger>
                  {isCompleted && (stats.length > 0 || hasGoalTimeline) && (
                    <TabsTrigger value="stats" className="rounded-none font-heading text-[11px] uppercase tracking-[0.16em] data-[state=active]:drop-shadow-[0_0_8px_#9bd6ff80] data-[state=active]:text-[#f8fbff] flex items-center gap-1.5 whitespace-nowrap">
                      <Target className="w-3.5 h-3.5" /> {t("matchFlow.stats")}
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="chat" className="p-4">
                  <GameDayMatchChat game={game} myClub={myClub} myPlayer={myPlayer} user={user} />
                </TabsContent>

                {isCompleted && (stats.length > 0 || hasGoalTimeline) && (
                  <TabsContent value="stats" className="p-4 space-y-4">
                    {hasGoalTimeline && (
                      <div>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">{t("matchFlow.goals")}</p>
                        <div className="space-y-0.5">
                          {allGoalEvents.map((ev, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs py-1.5 border-b border-border last:border-0">
                              <span className="text-muted-foreground w-8 shrink-0 text-right">
                                {ev.minute ? `${ev.minute}'` : "—"}
                              </span>
                              <Target className="w-3 h-3 text-success shrink-0" />
                              <span className="font-medium text-foreground">{ev.scorer_gamertag || "?"}</span>
                              {ev.assist_gamertag && (
                                <span className="text-muted-foreground flex items-center gap-0.5">
                                  <Zap className="w-2.5 h-2.5" />{ev.assist_gamertag}
                                </span>
                              )}
                              {ev.is_penalty && (
                                <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-warning/10 text-warning">PEN</span>
                              )}
                              <span className="ml-auto text-[10px] text-muted-foreground">{ev.teamName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {stats.length > 0 && (
                      <div>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">{t("matchFlow.playerRatings")}</p>
                        {stats.map(stat => (
                          <div key={stat.id} className="text-xs border border-border rounded px-2 py-2 flex items-center justify-between">
                            <span className="text-foreground font-medium">{stat.player_gamertag}</span>
                            <div className="flex items-center gap-3 text-muted-foreground">
                              {stat.goals > 0 && <span className="flex items-center gap-1 text-success"><Target className="w-3 h-3" />{stat.goals}</span>}
                              {stat.assists > 0 && <span className="flex items-center gap-1 text-primary"><Zap className="w-3 h-3" />{stat.assists}</span>}
                              <span className="font-semibold text-foreground">{stat.rating}/10</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                )}
              </Tabs>
            ) : (
              <div className="p-4">
                {isCompleted && stats.length > 0 ? (
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">{t("matchFlow.stats")}</p>
                    <div className="space-y-1.5">
                      {stats.map(stat => (
                        <div key={stat.id} className="text-xs border border-border rounded px-2 py-1.5 flex items-center justify-between">
                          <span className="font-medium">{stat.player_gamertag}</span>
                          <span className="text-muted-foreground">{stat.rating}/10</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {isLive ? t("matchFlow.matchInProgress") : t("matchFlow.noDetailsYet")}
                  </p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
