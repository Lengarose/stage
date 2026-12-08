import { useGameDayText } from "@/hooks/useGameDayText";
import { useState, useEffect, useMemo, useRef } from "react";
import { stageClient, resolveMyPlayerAndClub } from "@/api/stageClient";
import { useSearchParams } from "react-router-dom";
import { MessageSquare, MoreHorizontal, Plus, Radio, RefreshCw, Zap } from "lucide-react";
import { useChatNotifications } from "@/lib/ChatNotificationsContext";
import GameDayCard from "@/components/gameday/GameDayCard";
import { getGameDayAccent } from "@/lib/gameDayBanner";
import "@/components/gameday/gameDay.css";
import "@/components/gameday/gameDayDarkRed.css";
import GameDayBanner from "@/components/gameday/GameDayBanner";
import GameDayDetail from "@/components/gameday/GameDayDetail";
import GameDayTileBackgroundDialog, {
  GameDayTileBackgroundLayers,
  getGameDayTileBackgroundConfig,
  getGameDayTileBackgroundStyle,
  hasCustomGameDayTileBackground,
} from "@/components/gameday/GameDayTileBackgroundDialog";
import ArrangeGameDialog from "@/components/schedule/ArrangeGameDialog";
import FixtureSchedulerPanel from "@/components/schedule/FixtureSchedulerPanel";
import { createMatchFromFixture } from "@/lib/gameDayIntegration";
import {isHubMatch as isActiveGameDayMatch,isOfficialGameDayResult,filterGameDayMatches,enrichGameDayMatches} from '@/lib/gameDayHub';
import GameDayInsights from '@/components/gameday/GameDayInsights';
import GameDayResultDialog from '@/components/gameday/GameDayResultDialog';
import { isGameDayMatchSocketPayload, sameRecordId } from "@/lib/gameDayRealtime";
import { pickMyClubForMatch, uniqueIdentityClubs } from "@/lib/gameDayResultFlow";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { hasStagePlus } from "@/lib/subscriptionUtils";

function confirmedFixtureSourceKey(fixture, type) {
  if (!fixture?.id) return null;
  const sourceType = type === "regional_league" || type === "regional_league_fixture"
    ? "regional_league"
    : "competition";
  return `${sourceType}:${fixture.id}`;
}

function matchSourceKey(match) {
  if (!match?.source_fixture_id || !match?.source_fixture_type) return null;
  const sourceType = String(match.source_fixture_type);
  if (!["regional_league", "competition"].includes(sourceType)) return null;
  return `${sourceType}:${match.source_fixture_id}`;
}

export default function GameDay({ tournamentId: scopedTournamentId } = {}) {
  const gt = useGameDayText();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [myPlayer, setMyPlayer] = useState(null);
  const [myClub, setMyClub] = useState(null);
  const [presidentClub, setPresidentClub] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);
  const [pendingScheduleFixtures, setPendingScheduleFixtures] = useState([]);
  const [tournamentMap, setTournamentMap] = useState({});
  const [arrangeOpen, setArrangeOpen] = useState(false);
  const [opsOpen, setOpsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [gameDayConfig, setGameDayConfig] = useState(null);
  const [tileBackgroundDialog, setTileBackgroundDialog] = useState(null);
  const { getUnreadCount, registerChannel } = useChatNotifications();
  const scoreboardRef = useRef(null);
  useEffect(() => { games.forEach(game => registerChannel(game.id)); }, [games, registerChannel]);
  const chatUnread = selectedGame?.id ? getUnreadCount(selectedGame.id) : 0;
  const [loadError,setLoadError]=useState('');
  const [backendNotice,setBackendNotice]=useState('');
  const [scopeFilter,setScopeFilter]=useState('general');
  const [statusFilter,setStatusFilter]=useState('all');
  const [search,setSearch]=useState('');
  const [report,setReport]=useState(null);
  const loadVersion=useRef(0);

  const identityClubs = useMemo(
    () => uniqueIdentityClubs(
      myClub,
      presidentClub,
      myPlayer?.club_id ? { id: myPlayer.club_id } : null,
    ),
    [myClub, presidentClub, myPlayer?.club_id],
  );
  const selectedMatchClub = useMemo(
    () => (selectedGame ? pickMyClubForMatch(selectedGame, identityClubs) : null),
    [selectedGame, identityClubs],
  );

  useEffect(() => {
    let cancelled = false;
    stageClient.entities.GameDayConfig
      ?.filter({ key: "main" }, "-updated_date", 1)
      .then(rows => {
        if (!cancelled) setGameDayConfig(rows?.[0] || null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Keep `selectedGame` in sync with the live `games` list. Without this the
  // detail panel keeps a stale snapshot — e.g. the away player wouldn't see
  // the "Submit Result" form unlock when the home side submits.
  useEffect(() => {
    if (!selectedGame?.id) return;
    const fresh = games.find((g) => sameRecordId(g.id, selectedGame.id));
    if (fresh && fresh !== selectedGame) setSelectedGame(fresh);
  }, [games, selectedGame]);

  useEffect(() => {
    setOpsOpen(false);
    setChatOpen(false);
  }, [selectedGame?.id]);

  useEffect(() => {
    if (!selectedGame?.id) return;
    let stopped = false;

    const applyFreshMatch = (fresh) => {
      if (stopped || !fresh?.id || !sameRecordId(fresh.id, selectedGame.id)) return;
      if (!isGameDayMatchSocketPayload(fresh) && !fresh.status) return;
      if (scopedTournamentId && fresh.tournament_id !== scopedTournamentId) return;

      if (!isActiveGameDayMatch(fresh)) {
        setSelectedGame(null);
        setGames(prev => prev.filter(g => !sameRecordId(g.id, fresh.id)));
        return;
      }

      setSelectedGame((prev) => (prev && sameRecordId(prev.id, fresh.id) ? { ...prev, ...fresh } : fresh));
      setGames(prev => {
        if (prev.some(g => sameRecordId(g.id, fresh.id))) {
          return prev.map(g => sameRecordId(g.id, fresh.id) ? { ...g, ...fresh } : g);
        }
        return [fresh, ...prev];
      });
    };

    const unsubSelectedMatch = stageClient.entities.Match.subscribe((event) => {
      if (event?.type === "delete" && sameRecordId(event.id, selectedGame.id)) {
        setSelectedGame(null);
        setGames(prev => prev.filter(g => !sameRecordId(g.id, selectedGame.id)));
        return;
      }
      if (isGameDayMatchSocketPayload(event?.data) || event?.data?.status) {
        applyFreshMatch(event.data);
      }
    }, { id: selectedGame.id });

    async function refreshSelectedMatch() {
      const fresh = await stageClient.entities.Match.get(selectedGame.id).catch(() => null);
      applyFreshMatch(fresh);
    }

    refreshSelectedMatch();
    const intervalId = window.setInterval(refreshSelectedMatch, 10000);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
      unsubSelectedMatch?.();
    };
  }, [selectedGame?.id, scopedTournamentId]);

  const visibleGames = useMemo(() => {
    return filterGameDayMatches(games,{scope:scopeFilter,status:statusFilter,search});
  }, [games,scopeFilter,statusFilter,search]);
  useEffect(()=>{setSelectedGame(previous=>visibleGames.find(g=>sameRecordId(g.id,previous?.id))||visibleGames[0]||null);},[visibleGames]);

  useEffect(() => {
    let cancelled = false;
    let userEmail = null;
    let identityClubIds = new Set();
    let identityPlayerId = null;

    function matchBelongsToIdentity(data, alreadyOnHub) {
      if (alreadyOnHub) return true;
      if (!data) return false;
      if (data.home_club_id && identityClubIds.has(String(data.home_club_id))) return true;
      if (data.away_club_id && identityClubIds.has(String(data.away_club_id))) return true;
      if (identityPlayerId && (
        sameRecordId(data.home_player_id, identityPlayerId)
        || sameRecordId(data.away_player_id, identityPlayerId)
      )) return true;
      return false;
    }

    async function load() {
      try {
        const isAuthed = await stageClient.auth.isAuthenticated();
        if (!isAuthed || cancelled) {
          return;
        }

        const { user: u, player, club, presidentClub: ownedClub } = await resolveMyPlayerAndClub();
        if (!u || cancelled) return;
        setUser(u);
        userEmail = u.email;

        if (player) setMyPlayer(player);
        setMyClub(club || null);
        setPresidentClub(ownedClub || null);

        const clubs = uniqueIdentityClubs(
          club,
          ownedClub,
          player?.club_id ? { id: player.club_id } : null,
        );
        identityClubIds = new Set(clubs.map((row) => String(row.id)));
        identityPlayerId = player?.id || null;
        await loadGames(player?.id, clubs.map((row) => row.id));
        if(!cancelled)setLoadError('');
      } catch(error) {if(!cancelled)setLoadError(error.message||'GameDay could not be loaded.');} finally {
        if(!cancelled)setLoading(false);
      }
    }

    load();

    // Real-time subscription — keep live/active matches in the list.
    // Match channel is global: only apply events for fixtures already on the
    // hub or that belong to this identity's clubs/player.
    const unsubMatch = stageClient.entities.Match.subscribe((event) => {
      if (!userEmail) return;
      setGames(prev => {
        if (event.type === "delete") {
          return prev.filter(m => !sameRecordId(m.id, event.id));
        }
        const data = event.data;
        if (!isGameDayMatchSocketPayload(data)) return prev;

        // When scoped to a tournament, ignore matches from other tournaments
        if (scopedTournamentId && data.tournament_id !== scopedTournamentId) return prev;

        if (!isActiveGameDayMatch(data)) return prev.filter(m => !sameRecordId(m.id, data.id));

        const exists = prev.some(m => sameRecordId(m.id, data.id));
        if (!matchBelongsToIdentity(data, exists)) return prev;

        if (exists) {
          return prev.map(m => sameRecordId(m.id, data.id) ? { ...m, ...data } : m);
        }
        return [data, ...prev];
      });
    });

    return () => {cancelled=true;loadVersion.current++;unsubMatch();};
  }, [searchParams, scopedTournamentId, refreshTick]);

  async function loadGames(playerId, clubIds) {
    const version=++loadVersion.current;
    await stageClient.functions.invoke("reconcileArrangedGames",{}).catch(error=>console.error("[GameDay] Arranged match recovery failed",error));
    const ids = [...new Set((Array.isArray(clubIds) ? clubIds : [clubIds]).filter(Boolean).map(String))];
    await Promise.all(ids.map(clubId =>
      stageClient.functions.invoke("matchKickoff", { action: "settle_club_matches", club_id: clubId }).catch(() => null)
    ));
    // Fetch all scheduled/in_progress matches then filter in JS
    // Fetch from multiple angles to cover both club and player matches
    const fetchPromises = [];
    // This avoids N×status queries and stays within rate limits
    for (const clubId of ids) {
      fetchPromises.push(
        stageClient.entities.Match.filter({ home_club_id: clubId }, "-scheduled_date", 50),
        stageClient.entities.Match.filter({ away_club_id: clubId }, "-scheduled_date", 50),
      );
    }
    if (playerId) {
      fetchPromises.push(
        stageClient.entities.Match.filter({ home_player_id: playerId }, "-scheduled_date", 50),
        stageClient.entities.Match.filter({ away_player_id: playerId }, "-scheduled_date", 50),
      );
    }

    // Confirmed fixtures → Match for kickoff. Open / proposed GOST fixtures
    // stay visible for negotiation (FixtureSchedulerPanel) until accept creates
    // the Match. Kickoff remains confirmed-only.
    const PENDING_SCHEDULE_STATUSES = new Set(["open", "home_proposed", "away_proposed"]);
    const fixturePromises = [];
    for (const clubId of ids) {
      if (stageClient.entities.CompetitionFixture) {
        fixturePromises.push(
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ home_club_id: clubId, scheduling_status: "confirmed" }, "-confirmed_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ away_club_id: clubId, scheduling_status: "confirmed" }, "-confirmed_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ home_club_id: clubId, scheduling_status: "open" }, "-updated_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ away_club_id: clubId, scheduling_status: "open" }, "-updated_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ home_club_id: clubId, scheduling_status: "home_proposed" }, "-updated_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ away_club_id: clubId, scheduling_status: "home_proposed" }, "-updated_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ home_club_id: clubId, scheduling_status: "away_proposed" }, "-updated_date", 50).catch(() => []) },
          { type: "competition", promise: stageClient.entities.CompetitionFixture.filter({ away_club_id: clubId, scheduling_status: "away_proposed" }, "-updated_date", 50).catch(() => []) },
        );
      }
      if (stageClient.entities.RegionalLeagueFixture) {
        fixturePromises.push(
          { type: "regional_league", promise: stageClient.entities.RegionalLeagueFixture.filter({ home_club_id: clubId, scheduling_status: "confirmed" }, "-confirmed_date", 50).catch(() => []) },
          { type: "regional_league", promise: stageClient.entities.RegionalLeagueFixture.filter({ away_club_id: clubId, scheduling_status: "confirmed" }, "-confirmed_date", 50).catch(() => []) },
        );
      }
    }

    const [arrays, fixtureResults] = await Promise.all([
      Promise.all(fetchPromises.map(p => p.catch(() => []))),
      Promise.all(fixturePromises.map(item => item.promise.then(rows => ({ type: item.type, rows })))),
    ]);
    const matchMap = new Map();
    arrays.flat().forEach(m => matchMap.set(m.id, m));
    const notice = await enrichGameDayMatches(matchMap,
      query => stageClient.http.get('/game-day/matches',query),
      () => version === loadVersion.current);
    if(version!==loadVersion.current)return;
    setBackendNotice(notice);

    const clubIdSet = new Set(ids);
    const typedFixtures = fixtureResults
      .flatMap(result => (result.rows || []).map(fixture => ({ fixture, type: result.type })))
      .filter(({ fixture }) =>
        fixture?.id
        && (clubIdSet.has(String(fixture.home_club_id || "")) || clubIdSet.has(String(fixture.away_club_id || "")))
      );

    // Kickoff / Match materialization requires scheduling_status confirmed.
    // fixtureBase sets status:"scheduled" while still open — do not treat that as ready.
    const confirmedFixtures = typedFixtures.filter(({ fixture }) =>
      String(fixture.scheduling_status || "").toLowerCase() === "confirmed"
    );
    const pendingMap = new Map();
    for (const { fixture, type } of typedFixtures) {
      const sched = String(fixture.scheduling_status || "").toLowerCase();
      if (!PENDING_SCHEDULE_STATUSES.has(sched)) continue;
      if (type !== "competition") continue; // GOST surface — competition fixtures
      if (!pendingMap.has(fixture.id)) pendingMap.set(fixture.id, { fixture, type });
    }
    setPendingScheduleFixtures(Array.from(pendingMap.values()));

    const confirmedSourceKeys = new Set(
      confirmedFixtures
        .map(({ fixture, type }) => confirmedFixtureSourceKey(fixture, type))
        .filter(Boolean)
    );
    for (const { fixture, type } of confirmedFixtures) {
      const match = await createMatchFromFixture(fixture, type).catch(() => null);
      if(version!==loadVersion.current)return;
      if (match?.id) matchMap.set(match.id, {...matchMap.get(match.id),...match});
    }

    const requestedMatchId = searchParams.get("match");
    if (requestedMatchId) {
      const requested = matchMap.get(requestedMatchId)
        || await stageClient.entities.Match.get(requestedMatchId).catch(() => null);
      if(version!==loadVersion.current)return;
      if (requested?.id && isActiveGameDayMatch(requested)) {
        matchMap.set(requested.id, requested);
        setSelectedGame(requested);
      }
    }

    // Keep active matches + completed ones updated within last 24h; drop forfeit/cancelled
    let relevantGames = Array.from(matchMap.values()).filter((m) => {
      if (!isActiveGameDayMatch(m)) return false;
      const sourceKey = matchSourceKey(m);
      return isOfficialGameDayResult(m) || !sourceKey || confirmedSourceKeys.has(sourceKey);
    });

    // When scoped to a specific tournament, only show matches for that tournament
    if (scopedTournamentId) {
      relevantGames = relevantGames.filter(m => m.tournament_id === scopedTournamentId);
    }

    // Resolve each participant once for queue portraits and the split artwork.
    const participants = new Map();
    for (const match of relevantGames) for (const side of ['home','away']) {
      const club = Boolean(match.home_club_id || match.away_club_id);
      const id = match[`${side}_${club?'club':'player'}_id`];
      if (id) participants.set(`${club?'Club':'Player'}:${id}`, {id,entity:club?'Club':'Player'});
    }
    const portraits = new Map(await Promise.all([...participants].map(async([key,{id,entity}])=>{
      const record = await stageClient.entities[entity].get(id).catch(()=>null);
      return [key,record?.logo_url || record?.avatar_url || ''];
    })));
    relevantGames = relevantGames.map(match=>{
      const entity = match.home_club_id || match.away_club_id ? 'Club':'Player';
      return {...match,home_avatar_url:portraits.get(`${entity}:${match[entity==='Club'?'home_club_id':'home_player_id']}`),away_avatar_url:portraits.get(`${entity}:${match[entity==='Club'?'away_club_id':'away_player_id']}`)};
    });
    if(version!==loadVersion.current)return;
    setGames(relevantGames);
    if (requestedMatchId) {
      setSelectedGame(prev => (prev && relevantGames.some(g => sameRecordId(g.id, prev.id)) ? prev : null));
    }

    // Open the next playable match so Kickoff is visible without an extra click.
    if (!requestedMatchId) {
      const nextPlayable = relevantGames.find(m => m.status === "scheduled" || m.status === "in_progress")
        || relevantGames[0]
        || null;
      setSelectedGame(prev => (prev && relevantGames.some(g => g.id === prev.id) ? prev : nextPlayable));
    }

    // Build tournament lookup for competition labels — fetch all at once, not one per ID
    const tIds = [...new Set(
      relevantGames.map(m => m.tournament_id).filter(tid => tid && tid !== "ranked")
    )];
    if (tIds.length > 0) {
      const allTournaments = await stageClient.entities.Tournament.list("-created_date", 200);
      const tMap = {};
      allTournaments.forEach(t => { if (tIds.includes(t.id)) tMap[t.id] = t; });
      setTournamentMap(tMap);
    }
  }

  useEffect(() => {
    if (selectedGame?.id === searchParams.get("match") && searchParams.get("chat") === "1") setChatOpen(true);
  }, [selectedGame?.id, searchParams]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[60vh] items-center justify-center bg-[#07070b]">
        <RefreshCw className="h-8 w-8 animate-spin text-[#eef3fb]" />
      </div>
    );
  }

  const canCustomizeGameDayTiles = hasStagePlus(myPlayer);
  const matchScreensBackgroundConfig = canCustomizeGameDayTiles
    ? getGameDayTileBackgroundConfig(myPlayer, "match_screens")
    : { type: "default", url: "" };
  const matchScreensBackgroundStyle = getGameDayTileBackgroundStyle(matchScreensBackgroundConfig);
  const hasMatchScreensBg = hasCustomGameDayTileBackground(matchScreensBackgroundConfig);

  const detail = selectedGame ? (
    <GameDayDetail
      key={selectedGame.id}
      game={selectedGame}
      myClub={selectedMatchClub}
      myPlayer={myPlayer}
      user={user}
      accent={getGameDayAccent(gameDayConfig)}
      onOpenReport={setReport}
      opsOpen={opsOpen}
      chatOpen={chatOpen}
      onOpsOpenChange={setOpsOpen}
      onChatOpenChange={setChatOpen}
      matchDetailsBackgroundConfig={canCustomizeGameDayTiles ? getGameDayTileBackgroundConfig(myPlayer, "match_details") : undefined}
      canCustomizeGameDayTiles={canCustomizeGameDayTiles}
      onOpenTileBackgroundDialog={setTileBackgroundDialog}
      onGameUpdate={(updated) => {
        if (!isActiveGameDayMatch(updated)) {
          setSelectedGame(prev => sameRecordId(prev?.id, updated.id) ? null : prev);
          setGames(prev => prev.filter(g => !sameRecordId(g.id, updated.id)));
          return;
        }
        setSelectedGame(prev=>sameRecordId(prev?.id,updated.id)?{...prev,...updated}:prev);
        setGames(prev => prev.map(g => sameRecordId(g.id, updated.id) ? { ...g, ...updated } : g));
      }}
    />
  ) : (
    <div data-testid="gameday-empty-detail" className="flex min-h-[360px] flex-col items-center justify-center rounded-none border border-white/10 bg-[#111827] px-6 py-12 text-center shadow-[inset_0_0_80px_rgba(238,243,251,0.08)]">
      <Zap className="mb-3 h-10 w-10 text-[#eef3fb]/35" />
      <p className="font-heading text-sm font-black uppercase tracking-[0.22em] text-white/50">
        {t("matchFlow.selectGameDetails")}
      </p>
    </div>
  );

  const ActionTab = ({ children, onClick, disabled, className = "" }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative min-h-11 px-3 font-heading text-xs font-black uppercase tracking-normal text-white/85 transition hover:text-cyan-100 hover:drop-shadow-[0_0_6px_rgba(103,232,249,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:drop-shadow-[0_0_6px_rgba(103,232,249,0.65)] disabled:opacity-35",
        className
      )}
    >
      <span className="relative flex items-center justify-center gap-2">{children}</span>
    </button>
  );

  return (
    <div className="gameday-page landing-v2" style={{"--gd-accent":getGameDayAccent(gameDayConfig)}}>
      <GameDayBanner config={gameDayConfig}>
          {!scopedTournamentId && (
            <ActionTab
              onClick={() => setArrangeOpen(true)}
              tone="silver"
              className="gd-arrange"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("matchFlow.arrangeGame")}
            </ActionTab>
          )}
          <ActionTab
            disabled={!selectedGame}
            onClick={() => setOpsOpen(true)}
          >
            <Radio className="h-3.5 w-3.5" />
            {t("matchFlow.liveStream")}
          </ActionTab>
          <ActionTab
            disabled={!selectedGame}
            onClick={() => setChatOpen(true)}
            tone="silver"
            className="relative"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {t("matchFlow.chat")}
            {chatUnread > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#8eeeff] px-1 text-[10px] font-semibold leading-none text-black">
                {chatUnread > 99 ? "99+" : chatUnread}
              </span>
            ) : null}
          </ActionTab>
      </GameDayBanner>

      <div className="gd-workspace">
        <div className="gd-workspace-grid">
          <aside className={cn(
            "gd-queue relative flex min-h-0 min-w-0 w-full flex-col overflow-hidden border border-white/15 p-3",
            hasMatchScreensBg ? "bg-black/40" : "bg-gradient-to-b from-[#1b212c]/90 via-[#111827]/95 to-black/82",
          )}
          >
            <GameDayTileBackgroundLayers style={matchScreensBackgroundStyle} variant="panel" />
            <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f8fbff] to-transparent" />
            <div className="relative z-[1] flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="mb-3 flex shrink-0 items-center justify-between gap-3 px-2 pt-2">
                <div>
                  <p className="font-heading text-xs font-black uppercase tracking-[0.2em] text-[#f8fbff]">{gt("Match queue")}</p>
                  <p className={cn(
                    "mt-1 text-[10px] uppercase tracking-[0.16em]",
                    hasMatchScreensBg ? "text-white/85" : "text-white/35",
                  )}>
                    {visibleGames.length}/{games.length}{" "}{gt("visible")}</p>
                </div>
                {myPlayer ? (
                  <button
                    type="button"
                    aria-label={gt("Change Match Screens background")}
                    onClick={() => setTileBackgroundDialog({ tileKey: "match_screens", title: "Match Screens" })}
                    className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 bg-black/35 text-white/65 transition hover:border-[#f8fbff]/60 hover:bg-[#d8dee8]/15 hover:text-white"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <div className="mb-3 space-y-2 px-2"><input aria-label={gt("Search matches")} placeholder={gt("Search matches")} value={search} onChange={e=>setSearch(e.target.value)} className="h-11 w-full border border-white/20 bg-black/25 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"/><select aria-label={gt("Match competition scope")} value={scopeFilter} onChange={e=>setScopeFilter(e.target.value)} className="h-11 w-full border border-white/20 bg-[#0b1019] px-3 text-xs text-white"><option value="general">{gt("General - All games")}</option><option value="gost">GOST</option><option value="regional">{gt("Regional")}</option><option value="regional_cup">{gt("Regional Cups")}</option><option value="tournament">{gt("Tournament")}</option><option value="friendly">{gt("Friendly")}</option></select><div className="grid grid-cols-4 gap-1" aria-label={gt("Match status")}>{['all','upcoming','live','completed'].map(status=><button type="button" key={status} aria-pressed={statusFilter===status} onClick={()=>setStatusFilter(status)} className={cn('gd-filter min-h-11 min-w-0 px-0 text-[10px] sm:text-xs tracking-normal capitalize focus-visible:ring-2 focus-visible:ring-cyan-400',statusFilter===status?'is-active text-white':'text-white/55')}>{gt(status)}</button>)}</div></div>
              {backendNotice&&<p role="status" className="p-2 text-sm text-amber-200">{gt(backendNotice)}</p>}
              {loadError&&<p role="alert" className="p-2 text-sm text-red-300">{gt(loadError)}<button type="button" onClick={()=>setRefreshTick(n=>n+1)} className="ml-2 min-h-11 text-cyan-300">{gt("Retry")}</button></p>}
              {pendingScheduleFixtures.length > 0 && !scopedTournamentId && ['all','upcoming'].includes(statusFilter) && ['general','gost'].includes(scopeFilter) ? (
                <div className="mx-2 mb-3 shrink-0 space-y-2">
                  <p className="px-1 font-heading text-[10px] font-black uppercase tracking-[0.18em] text-[#f8fbff]/70">{gt("Schedule · GOST")}</p>
                  {pendingScheduleFixtures.map(({ fixture }) => {
                    const panelClub = identityClubs.find((c) =>
                      String(c?.id) === String(fixture.home_club_id) || String(c?.id) === String(fixture.away_club_id)
                    ) || myClub;
                    return (
                      <div
                        key={fixture.id}
                        className="border border-[#eef3fb]/18 bg-black/45 p-2.5"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                          <p className="truncate text-[11px] font-semibold text-white/90">
                            {fixture.home_club_name} vs {fixture.away_club_name}
                          </p>
                          <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-white/40">
                            {gt(String(fixture.scheduling_status || "open").replace(/_/g, " "))}
                          </span>
                        </div>
                        <p className="mb-2 truncate px-0.5 text-[10px] uppercase tracking-wider text-white/35">
                          {fixture.competition_name || fixture.competition_slug || "GOST"}
                          {fixture.matchday ? ` · ${gt("Matchday {number}", {number:fixture.matchday})}` : ""}
                        </p>
                        <FixtureSchedulerPanel
                          fixture={fixture}
                          fixtureType="competition"
                          myClub={panelClub}
                          myEmail={user?.email || myPlayer?.email || ""}
                          myGamertag={myPlayer?.gamertag || user?.email || ""}
                          onUpdate={() => setRefreshTick((v) => v + 1)}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : null}
              {!loadError && visibleGames.length === 0 ? (
                <div className="mx-2 rounded-sm border border-white/10 px-4 py-8 text-center">
                  <Zap className="mx-auto mb-2 h-8 w-8 text-white/20" />
                  <p className="text-sm text-white/55">
                    {games.length === 0 && pendingScheduleFixtures.length === 0
                      ? t("matchFlow.noScheduledGames")
                      : games.length === 0
                        ? gt("Confirm a GOST schedule above to unlock kickoff.")
                        : gt("No matches match these filters.")}
                  </p>
                </div>
              ) : (
                <div className="gd-queue-list">
                  {visibleGames.map(game => (
                    <GameDayCard
                      key={game.id}
                      game={game}
                      selected={selectedGame?.id === game.id}
                      unreadCount={getUnreadCount(game.id)}
                      onClick={() => { setSelectedGame(game); if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => scoreboardRef.current?.scrollIntoView({behavior:"smooth", block:"start"})); }}
                      myClub={pickMyClubForMatch(game, identityClubs)}
                      myPlayer={myPlayer}
                      tournament={tournamentMap[game.tournament_id]}
                      glass={hasMatchScreensBg}
                    />
                  ))}
                </div>
              )}
            </div>
          <a href="/schedule?view=fixtures&filter=results" className="block px-4 py-3 text-sm text-white hover:text-cyan-200">{gt("Older matches · Schedule results →")}</a>
          </aside>

          <div ref={scoreboardRef} className="min-h-0 min-w-0 scroll-mt-4">
            {detail}
          </div>
        </div>
      </div>

      {selectedGame&&<GameDayInsights key={`insights:${selectedGame.id}`} game={selectedGame}/>}
      {report&&<GameDayResultDialog key={`report:${report.game.id}`} report={report} onClose={()=>{report.onClose?.();setReport(null);}}/>}

      <ArrangeGameDialog
        user={user}
        open={arrangeOpen}
        onClose={() => setArrangeOpen(false)}
        myPlayer={myPlayer}
        myClub={presidentClub || myClub}
        accent={getGameDayAccent(gameDayConfig)}
        onSent={() => {
          setArrangeOpen(false);
          setRefreshTick(value => value + 1);
        }}
      />

      <GameDayTileBackgroundDialog
        open={Boolean(tileBackgroundDialog)}
        onOpenChange={(open) => {
          if (!open) setTileBackgroundDialog(null);
        }}
        player={myPlayer}
        tileKey={tileBackgroundDialog?.tileKey}
        tileTitle={tileBackgroundDialog?.title}
        canCustomize={canCustomizeGameDayTiles}
        onPlayerChanged={(updated) => setMyPlayer((prev) => ({ ...(prev || {}), ...updated }))}
      />
    </div>
  );
}
