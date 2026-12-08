import IdentityAvatar from "@/components/profile/IdentityAvatar";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Shield, Trophy, BarChart3, User, ArrowLeftRight,
  ShoppingBag, Video, UsersRound, Handshake,
  Palette, ChevronDown, Newspaper, ShieldAlert, Settings,
  Inbox, CalendarDays, Zap, Coins, Moon, LogOut, Star, Bell,
  MessagesSquare, Globe2, Activity, HelpCircle,
  X, LayoutDashboard, UserCog, Archive, Mail, Menu, Compass,
} from "lucide-react";
import "./navigation/arenaNavigation.css";
import "./navigation/darkRedNavigation.css";
import "./navigation/darkPurpleNavigation.css";
import "./profile/profileDarkRed.css";
import LogoImg from '@/assets/Stadium Logo.png';
import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { stageClient, resolveMyPlayerAndClub } from "@/api/stageClient";
import { useAuth } from "@/lib/AuthContext";
import { isAppAdminUser, shouldShowAdminHeader } from "@/lib/adminAuth";
import { processPlayerSalary } from "@/lib/salaryProcessor";
import { normalizeSubscriptionTier } from "@/lib/subscriptionUtils";
import { useTranslation } from "@/hooks/useTranslation";
import ProfileCompletionModal from "./ProfileCompletionModal";
import ClubOnboardingModal from "./ClubOnboardingModal";
import TutorialPopup from "./onboarding/TutorialPopup";
import NotificationBell from "./NotificationBell";
import { useChatNotifications } from "@/lib/ChatNotificationsContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getLiveDarkBackgroundUrl,
  getLiveDarkFx,
  LIVE_DARK_BG_CHANGE_EVENT,
} from "@/lib/liveDarkBackground";
import { isFullBleedRoute, isNewsFullBleedRoute, isTournamentHubFullBleedRoute } from "@/lib/profileRouteLayout";
import { isBannerStickyFullBleedRoute, isScheduleFullBleedRoute } from "@/lib/pageBanner";
import { PAGE_GUIDE_STEPS_EN } from "@/lib/pageWalkthroughCopy";
import { useTransferWindowStatus } from "@/lib/useTransferWindowStatus";
import {
  filterTransferWindowNavGroups,
  getTransferWindowIndicatorLabel,
} from "@/lib/transferWindowAccess";
import { isPresidentAccountIntent, readAccountIntent, writeAccountIntent } from "@/lib/accountIntent";

/** Paths that only match exactly (never as a prefix for child routes). */
const NAV_ROOT_PATHS = new Set(["/", "/admin"]);

function readNavIdentity() {
  try {
    return {
      myPlayerId: localStorage.getItem("stage_player_id"),
      myClubId: localStorage.getItem("stage_club_id"),
    };
  } catch {
    return { myPlayerId: null, myClubId: null };
  }
}

function isNavItemActive(itemPath, pathname) {
  if (pathname === itemPath) return true;
  const { myPlayerId, myClubId } = readNavIdentity();
  // Tournament "My Profile" / "My Club" stay lit on own detail pages
  if (itemPath === "/tournaments/profile-player" && myPlayerId && pathname === `/players/${myPlayerId}`) {
    return true;
  }
  if (itemPath === "/tournaments/profile-club" && myClubId && pathname === `/clubs/${myClubId}`) {
    return true;
  }
  if (itemPath === "/tournaments/players" && pathname.startsWith("/players/")) return true;
  if (itemPath === "/tournaments/clubs" && pathname.startsWith("/clubs/")) return true;
  if (NAV_ROOT_PATHS.has(itemPath)) return false;
  return pathname.startsWith(`${itemPath}/`);
}

function findActiveNavItem(items, pathname) {
  let best = null;
  for (const item of items) {
    if (!isNavItemActive(item.path, pathname)) continue;
    if (!best || item.path.length > best.path.length) best = item;
  }
  return best;
}

function findActiveInGroups(groups, pathname) {
  for (const group of groups) {
    const item = findActiveNavItem(group.items, pathname);
    if (item) return { group, item };
  }
  return null;
}

/* ── constants ─────────────────────────────────────────────── */
const SUBSCRIPTION_LABELS = {
  free: "free",
  stage_plus: "stage plus",
};

const THEMES = [
  { id: "theme-dark",   label: "Dark Blue",      icon: Moon },
  { id: "theme-red",    label: "Dark Red",       icon: Palette },
  { id: "theme-purple", label: "Dark Purple",    icon: Palette },
  { id: "theme-video",  label: "Live Dark", icon: Video },
  { id: "theme-custom", label: "Custom",    icon: Palette },
];

// Keep hidden theme definitions for later and for removing old root classes.
const SELECTABLE_THEMES = THEMES.filter((item) => !["theme-purple", "theme-custom"].includes(item.id));

function readStoredTheme() {
  const saved = localStorage.getItem("stage-theme");
  return SELECTABLE_THEMES.some((item) => item.id === saved) ? saved : "theme-dark";
}

function getPlayerGroups(t, clubPath) {
  const homeItems = [
    { path: "/",            icon: Home,            label: t("nav.welcome") },
    { path: "/dashboard", icon: LayoutDashboard, label: t("nav.dashboard") },
    { path: "/profile",     icon: User,            label: t("nav.myProfile") },
    { path: "/inbox",       icon: Inbox,           label: t("nav.inbox") },
    { path: "/schedule",    icon: CalendarDays,    label: t("nav.schedule") },
  ];
  if (clubPath && clubPath !== "/clubs") {
    homeItems.splice(3, 0, { path: clubPath, icon: Shield, label: t("nav.myClub") });
  }
  return [
    { label: t("nav.home"), items: homeItems },
    {
      label: t("nav.compete"),
      items: [
        { path: "/game-day",        icon: Zap,       label: t("nav.gameDay") },
        { path: "/competitions",    icon: Star,      label: t("nav.gost") },
        { path: "/leagues",         icon: Globe2,    label: t("nav.regionalLeagues") },
        { path: "/tournaments",     icon: Trophy,    label: t("nav.tournaments") },
        { path: "/rankings",        icon: BarChart3, label: t("nav.rankings") },
      ],
    },
    {
      label: t("nav.market"),
      items: [
        { path: "/directory", icon: UsersRound, label: "STAGE Directory" },
        { path: "/transfer-market", icon: ArrowLeftRight, label: t("nav.transfers") },
        { path: "/lifestyle",       icon: Coins,          label: t("nav.lifestyle") },
      ],
    },
    {
      label: t("nav.discover"),
      items: [
        { path: "/the-stands", icon: Trophy, label: "The Stands" },
        { path: "/community",    icon: MessagesSquare, label: t("nav.discord") },
        { path: "/news",  icon: Newspaper,   label: t("nav.news") },
        { path: "/store", icon: ShoppingBag, label: t("nav.store") },
      ],
    },
  ];
}

function getTournamentLimitedGroups(t, tournamentId, participantType) {
  const tid = tournamentId || "";
  const isPlayerType = participantType === "player";

  const communityItems = isPlayerType
    ? [{ path: "/tournaments/players", icon: UsersRound, label: t("nav.players") }]
    : [{ path: "/tournaments/clubs",   icon: Shield,     label: t("nav.clubs") }];
  communityItems.push({ path: "/tournaments/trophy", icon: Trophy, label: t("nav.trophy") });

  const profileItems = isPlayerType
    ? [{ path: "/tournaments/profile-player", icon: User, label: t("nav.myProfile") }]
    : [{ path: "/tournaments/profile-club", icon: Shield, label: t("nav.myClub") }];
  profileItems.push({ path: "/tournaments/settings", icon: Settings, label: t("nav.settings") });

  return [
    {
      label: t("nav.tournament"),
      items: [
        { path: `/tournaments/${tid}`,   icon: Trophy,       label: t("nav.tournament") },
        { path: "/tournaments/game-day", icon: Zap,          label: t("nav.gameDay") },
        { path: "/tournaments/schedule", icon: CalendarDays, label: t("nav.schedule") },
        { path: "/tournaments/inbox",    icon: Inbox,        label: t("nav.inbox") },
      ],
    },
    { label: isPlayerType ? t("nav.players") : t("nav.clubs"), items: communityItems },
    { label: t("nav.profile"), items: profileItems },
  ];
}

function getPresidentGroups(t, clubPath, hasPlayer) {
  const homeItems = [
    { path: "/",            icon: Home,            label: t("nav.welcome") },
    { path: "/dashboard", icon: LayoutDashboard, label: t("nav.dashboard") },
    { path: "/inbox",       icon: Inbox,           label: t("nav.inbox") },
    { path: "/schedule",    icon: CalendarDays,    label: t("nav.schedule") },
    { path: clubPath || "/clubs", icon: Shield,    label: t("nav.myClub") },
  ];
  if (hasPlayer) homeItems.splice(2, 0, { path: "/profile", icon: User, label: t("nav.myProfile") });
  return [
    { label: t("nav.home"), items: homeItems },
    {
      label: t("nav.market"),
      items: [
        { path: "/directory", icon: UsersRound, label: "STAGE Directory" },
        // No Scouting entry here: this is the president nav, and scouting rights
        // follow a club-attached *player* row. A president without one would only
        // ever reach the "join a club" screen.
        { path: "/transfer-market", icon: ArrowLeftRight, label: t("nav.transfers") },
      ],
    },
    {
      label: t("nav.compete"),
      items: [
        { path: "/game-day",        icon: Zap,       label: t("nav.gameDay") },
        { path: "/competitions",    icon: Star,      label: t("nav.gost") },
        { path: "/leagues",         icon: Globe2,    label: t("nav.regionalLeagues") },
        { path: "/tournaments",     icon: Trophy,    label: t("nav.tournaments") },
        { path: "/rankings",        icon: BarChart3, label: t("nav.rankings") },
      ],
    },
    {
      label: t("nav.discover"),
      items: [
        { path: "/the-stands", icon: Trophy, label: "The Stands" },
        { path: "/news",  icon: Newspaper,   label: t("nav.news") },
        { path: "/community", icon: MessagesSquare, label: t("nav.discord") },
        { path: "/store", icon: ShoppingBag, label: t("nav.store") },
      ],
    },
  ];
}

function getAdminGroups(t) {
  return [
    {
      label: t("admin.nav.admin"),
      items: [
        { path: "/admin", icon: ShieldAlert, label: t("admin.nav.dashboard") },
        { path: "/admin/gameday", icon: CalendarDays, label: t("admin.nav.gameDay") },
        { path: "/admin/players", icon: UsersRound, label: t("admin.nav.players") },
        { path: "/admin/identity-claims", icon: User, label: t("admin.nav.identityClaims") },
        { path: "/admin/clubs", icon: Shield, label: t("admin.nav.clubs") },
        { path: "/admin/rankings", icon: BarChart3, label: t("admin.nav.rankings") },
        { path: "/admin/analytics", icon: Activity, label: t("admin.nav.analytics") },
        { path: "/admin/leagues", icon: Globe2, label: t("admin.nav.leagues") },
        { path: "/admin/gost", icon: Star, label: t("admin.nav.gost") },
        { path: "/admin/tournaments", icon: Trophy, label: t("admin.nav.tournaments") },
        { path: "/admin/international-tournaments", icon: Globe2, label: t("admin.nav.international") },
        { path: "/admin/store", icon: ShoppingBag, label: t("admin.nav.store") },
        { path: "/admin/match-archive", icon: Archive, label: t("admin.nav.matchArchive") },
        { path: "/admin/identity-repair", icon: UserCog, label: t("admin.nav.identityRepair") },
      ],
    },
    {
      label: t("admin.nav.operations"),
      items: [
        { path: "/admin/trophies", icon: Trophy, label: t("admin.nav.trophies") },
        { path: "/admin/rewards", icon: Star, label: t("admin.nav.rewards") },
        { path: "/admin/news", icon: Newspaper, label: t("admin.nav.news") },
        { path: "/admin/the-stands", icon: Newspaper, label: "The Stands" },
      { path: "/admin/discord", icon: MessagesSquare, label: "Discord" },
        { path: "/admin/lifestyles", icon: Coins, label: t("admin.nav.lifestyles") },
        { path: "/admin/transfers", icon: ArrowLeftRight, label: t("admin.nav.transfers") },
        { path: "/admin/home", icon: Palette, label: t("admin.nav.homePage") },
        { path: "/admin/landing", icon: Palette, label: t("admin.nav.landingPage") },
      ],
    },
    {
      id: "mail",
      label: t("admin.nav.mail"),
      items: [
        { path: "/admin/mail", icon: Mail, label: t("admin.mail.inbox") },
      ],
    },
    {
      label: t("admin.nav.community"),
      items: [
        { path: "/the-stands", icon: Trophy, label: "The Stands" },
        { path: "/community", icon: MessagesSquare, label: t("admin.nav.discord") },
      ],
    },
  ];
}

/* ── Layout typography ───────────────────────────────────── */
const TEAL = "#00E5BD";
const headingFont = { fontFamily: "var(--font-heading)" };

const MOBILE_WALKTHROUGHS = [
  { path: "/the-stands", label: "The Stands", title: "Watch and predict", steps: [
    "Browse live matches, upcoming broadcasts and featured games. Open a match centre to watch an available stream; private GameDay controls stay private.",
    "Predict the normal-time score before kickoff. Players, contracted members, managers and staff cannot predict their own matches or clubs. Predictions have no stakes, points or rewards.",
    "Compare accuracy within one competition edition after at least five settled predictions. Use My predictions to follow your record and set kickoff reminders on upcoming matches.",
  ] },
  {
    path: "/leagues",
    label: "Regional Leagues",
    title: "Follow your regional season",
    steps: [
      "Find your region and open a league to see its selected season, clubs, fixtures, table and rules.",
      "Use Your club’s participation to apply during registration, then confirm in the shared confirmation week. Sporting placement determines your group.",
      "Check the published schedule in your local time. Regional Cups have their own page; GOST qualification is not open yet.",
    ],
  },
  {
    path: "/regional-cups",
    label: "Regional Cups",
    title: "Follow your Regional Cup",
    steps: [
      "Open your region’s Cup and selected edition to see participants, the stored draw and round progress.",
      "Open a real fixture on GameDay. A bye advances a club without creating a match; the next draw waits for definitive round results.",
      "Check the edition’s captured rules, trophy and prize details. A listed prize and a completed payment are different statuses.",
    ],
  },
  {
    path: "/tournaments/game-day",
    label: "Tournament match",
    title: "Tournament match day",
    steps: [
      "Use this screen for tournament fixtures that need to be played or confirmed.",
      "Open a match to see opponent, rules, deadline and result actions.",
      "Submit results carefully because tournament standings depend on this flow.",
    ],
  },
  {
    path: "/tournaments/schedule",
    label: "Tournament schedule",
    title: "Tournament schedule",
    steps: [
      "Check tournament fixtures, rounds and deadlines here.",
      "Use this before match day to understand what is coming next.",
      "If timing needs coordination, continue through Inbox or the match detail.",
    ],
  },
  {
    path: "/tournaments/inbox",
    label: "Tournament inbox",
    title: "Tournament inbox",
    steps: [
      "Tournament invites, match messages and admin decisions arrive here.",
      "Open each item to accept, respond, or continue the tournament flow.",
      "Unread items usually mean your tournament progress needs attention.",
    ],
  },
  {
    path: "/tournaments/players",
    label: "Tournament players",
    title: "Tournament players",
    steps: [
      "Review registered players and tournament participants here.",
      "Open profiles to inspect identity, eligibility and performance context.",
      "Use this page before matches to understand who is active in the bracket or league.",
    ],
  },
  {
    path: "/tournaments/clubs",
    label: "Tournament clubs",
    title: "Tournament clubs",
    steps: [
      "Review registered clubs and tournament teams here.",
      "Open club profiles to inspect squad, manager and tournament context.",
      "Use this page before matches to understand opponents and participants.",
    ],
  },
  {
    path: "/game-day",
    label: "GameDay",
    title: "Match day",
    steps: [
      "Start here when you have a fixture to play, confirm, or follow live.",
      "Open the match card to see opponent, deadline, chat, stream and result actions.",
      "After the game, submit the result and keep evidence ready if there is a dispute.",
    ],
  },
  {
    path: "/competitions",
    label: "Compete",
    title: "Compete",
    steps: [
      "Use this page to choose what kind of competition you want to enter.",
      "Open a competition to see format, entry rules, standings and available actions.",
      "If you are not sure where to start, go from Competitions to Register or Tournaments.",
    ],
  },
  {
    path: "/clubs",
    label: "Club",
    title: "Club hub",
    steps: [
      "Find clubs, open your club profile, or inspect another team before a match.",
      "Club managers manage identity, squad, finance and operations from the club detail page.",
      "Players can use club pages to understand rosters, activity and recruitment fit.",
    ],
  },
  {
    path: "/schedule",
    label: "Schedule",
    title: "Schedule",
    steps: [
      "Check upcoming fixtures and deadlines here before going to GameDay.",
      "Use filters or calendar views to find the match that needs attention.",
      "If a time needs to be arranged, use the match details or inbox proposal flow.",
    ],
  },
  {
    path: "/inbox",
    label: "Inbox",
    title: "Inbox",
    steps: [
      "This is where match proposals, contract offers, club messages and requests arrive.",
      "Open a message to accept, decline, reply, or continue the related action.",
      "Unread items usually mean something needs a decision before you continue.",
    ],
  },
  {
    path: "/tournaments",
    label: "Tournament",
    title: "Tournaments",
    steps: [
      "Browse available tournaments and open one to inspect rules, teams and schedule.",
      "Admins and eligible club managers can create or manage tournaments from tournament controls.",
      "Players should check registration status and deadlines before match day starts.",
    ],
  },
  {
    path: "/international",
    label: "International",
    title: "International",
    steps: [
      "Use this area for national competitions and international tournament formats.",
      "Open a tournament card to see eligibility, squad rules and current phase.",
      "Follow the page prompts to register, vote, build squads, or track progress.",
    ],
  },
  {
    path: "/register-league",
    label: "Register",
    title: "Register",
    steps: [
      "Open your club’s participation from Regional Leagues and review the published regional dates.",
      "Register your club for a region; sporting placement determines its division and group.",
      "Return during the shared confirmation week and select at least three eligible Plus players.",
    ],
  },
  {
    path: "/rankings",
    label: "Rankings",
    title: "Rankings",
    steps: [
      "Compare players, clubs and competition performance here.",
      "Use ranking context to understand form, activity and who is moving up.",
      "Open profiles from rankings when you want deeper stats and club context.",
    ],
  },
  {
    path: "/directory",
    label: "STAGE Directory",
    title: "STAGE Directory",
    steps: [
      "Switch between Players, Clubs and Managers to explore the STAGE community.",
      "Search by name, narrow the filters, or switch between grid and list views.",
      "Open a profile to see more. Contract offers belong in the Transfer Room.",
    ],
  },
  {
    path: "/free-agents",
    label: "Free Agents",
    title: "Free agents",
    steps: [
      "Find players who are available for clubs or looking for opportunities.",
      "Open a player profile before contacting or recruiting them.",
      "Use Inbox when you are ready to move from interest to action.",
    ],
  },
  {
    path: "/scouting",
    label: "Scouting",
    title: "Scouting",
    steps: [
      "File a report on any player your club should look at, backed by video links.",
      "The squad can vote on a report once the manager opens a vote — it's advisory.",
      "The manager decides: send a contract offer from the report, or shelve it.",
    ],
  },
  {
    path: "/transfer-market",
    label: "Transfer Room",
    title: "Transfer Room",
    steps: [
      "Browse players and transfer opportunities across the market.",
      "Use filters to narrow by role, value, availability or club context.",
      "Open a transfer detail before making a move so the terms are clear.",
    ],
  },
  {
    path: "/wallet",
    label: "Wallet",
    title: "Wallet",
    steps: [
      "Track your balance, rewards and financial activity here.",
      "Check recent movements before making club, contract or store decisions.",
      "If something looks wrong, keep the transaction visible before contacting an admin.",
    ],
  },
  {
    path: "/social",
    label: "Feed",
    title: "Feed",
    steps: [
      "Use the feed to follow community updates, club moments and player activity.",
      "Post or react when the page offers social actions.",
      "Open profiles, clubs or news items from the feed when something needs context.",
    ],
  },
  {
    path: "/community",
    label: "Discord",
    title: "Discord",
    steps: [
      "This page connects the app community and Discord-style coordination.",
      "Use it when you need broader discussion, announcements or community links.",
      "For private match or contract actions, use Inbox instead.",
    ],
  },
  {
    path: "/profile",
    label: "Profile",
    title: "Profile",
    steps: [
      "This is your player identity: stats, reputation, trophies and public information.",
      "Keep your profile complete so clubs and tournament admins can understand your role.",
      "Use club links, trophy sections and activity to move into deeper details.",
    ],
  },
  {
    path: "/search",
    label: "Search",
    title: "Search",
    steps: [
      "Search across players, clubs and key app content from one place.",
      "Use precise names when you know them, or broad terms when discovering.",
      "Open a result to continue into the correct page flow.",
    ],
  },
  {
    path: "/lifestyle",
    label: "Lifestyle",
    title: "Lifestyle",
    steps: [
      "Browse lifestyle items and identity upgrades for your STAGE presence.",
      "Open an item to understand its price, effect and availability.",
      "Check Wallet first if you are planning purchases or rewards spending.",
    ],
  },
  {
    path: "/store",
    label: "Store",
    title: "Store",
    steps: [
      "Use the store for purchasable items, upgrades and unlocks.",
      "Open an item before buying so you understand cost and ownership.",
      "Wallet shows your balance and recent transactions after store activity.",
    ],
  },
  {
    path: "/news",
    label: "News",
    title: "News",
    steps: [
      "Read announcements, competition updates and platform news here.",
      "Open articles when you need the full context behind a change or event.",
      "Important news may affect registration windows, schedules or admin decisions.",
    ],
  },
  {
    path: "/dashboard",
    label: "Home",
    title: "Home",
    steps: PAGE_GUIDE_STEPS_EN.dashboard,
  },
  {
    path: "/contracts",
    label: "Contracts",
    title: "Contracts",
    steps: PAGE_GUIDE_STEPS_EN.contracts,
  },
];

const MOBILE_WALKTHROUGH_KEYS_BY_PATH = {
  "/tournaments/game-day": "tournamentMatch",
  "/tournaments/schedule": "tournamentSchedule",
  "/tournaments/inbox": "tournamentInbox",
  "/tournaments/players": "tournamentPlayers",
  "/tournaments/clubs": "tournamentClubs",
  "/game-day": "matches",
  "/competitions": "compete",
  "/clubs": "club",
  "/schedule": "schedule",
  "/inbox": "inbox",
  "/tournaments": "tournaments",
  "/international": "international",
  "/register-league": "register",
  "/rankings": "rankings",
  "/directory": "directory",
  "/players-list": "players",
  "/presidents-list": "presidents",
  "/free-agents": "freeAgents",
  "/scouting": "scouting",
  "/transfer-market": "transfers",
  "/wallet": "wallet",
  "/social": "feed",
  "/community": "discord",
  "/profile": "profile",
  "/search": "search",
  "/lifestyle": "lifestyle",
  "/store": "store",
  "/news": "news",
  "/dashboard": "dashboard",
  "/contracts": "contracts",
};

const NAV_LABEL_KEYS = {
  "Home": "home",
  "Welcome": "welcome",
  "Dashboard": "dashboard",
  "Matchs": "matches",
  "Matches": "matches",
  "GameDay": "gameDay",
  "Compete": "compete",
  "Competitions": "compete",
  "GOST": "compete",
  "Regional Leagues": "compete",
  "Club": "club",
  "Clubs": "club",
  "My Club": "myClub",
  "More": "more",
  "Schedule": "schedule",
  "Inbox": "inbox",
  "Notifications": "notifications",
  "Tournaments": "tournaments",
  "Tournament": "tournament",
  "International": "international",
  "Register": "register",
  "Rankings": "rankings",
  "Players": "players",
  "Presidents": "presidents",
  "Free Agents": "freeAgents",
  "Scouting": "scouting",
  "Transfers": "transfers",
  "Transfer Room": "transfers",
  "Wallet": "wallet",
  "Feed": "feed",
  "Discord": "discord",
  "Profile": "profile",
  "My Profile": "myProfile",
  "Search": "search",
  "Lifestyle": "lifestyle",
  "Store": "store",
  "News": "news",
  "Settings": "settings",
  "Trophy": "trophy",
};

function translateNavLabel(t, label) {
  const key = NAV_LABEL_KEYS[label];
  return key ? t(`nav.${key}`) : label;
}

function getMobileWalkthrough(pathname) {
  if (!pathname || pathname.startsWith("/settings")) return null;
  const normalized = pathname.replace(/\/$/, "") || "/";
  const sorted = [...MOBILE_WALKTHROUGHS].sort((a, b) => b.path.length - a.path.length);
  const guide = sorted.find((item) => normalized === item.path || normalized.startsWith(`${item.path}/`));
  if (!guide) return null;
  return { ...guide, i18nKey: MOBILE_WALKTHROUGH_KEYS_BY_PATH[guide.path] };
}

const getEafcDropdownStyle = (isWhiteTheme = false, arena = false) => arena ? {
  background: isWhiteTheme ? "linear-gradient(145deg, #ffffff, #eef5fc)" : "linear-gradient(145deg, #101c31, #090f1d)",
  border: isWhiteTheme ? "1px solid #b7cce0" : "1px solid #2d4665",
  borderTop: isWhiteTheme ? "2px solid #4885b4" : "2px solid #96d6ff",
  borderRadius: 0,
  boxShadow: isWhiteTheme ? "0 15px 28px rgba(15,23,42,0.14)" : "0 15px 28px rgba(0,0,0,0.45)",
} : ({
  background: isWhiteTheme
    ? "linear-gradient(160deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.98) 100%)"
    : "linear-gradient(160deg, #0c1426 0%, #080f1d 100%)",
  border: "1px solid rgba(0,229,189,0.14)",
  borderTop: "2px solid #00E5BD",
  borderRadius: "0 0 3px 3px",
  boxShadow: isWhiteTheme
    ? "0 20px 50px rgba(15,23,42,0.14), 0 0 24px rgba(0,229,189,0.05)"
    : "0 20px 50px rgba(0,0,0,0.8), 0 0 30px rgba(0,229,189,0.05)",
});

function EafcNavLink({ to, onClick, isActive, icon: Icon, children, isWhiteTheme = false, arena = false }) {
  return (
    <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
      <Link
        to={to}
        onClick={onClick}
        className={cn(
          "relative flex cursor-pointer select-none items-center gap-2.5 px-3 py-2.5 outline-none transition-colors",
          arena ? (isWhiteTheme ? "text-slate-900/80 hover:text-slate-900" : "text-white/80 hover:text-white") : (isActive ? "text-[#00E5BD]" : (isWhiteTheme ? "text-slate-900/75 hover:text-slate-900" : "text-white/55 hover:text-white"))
        )}
        style={{
          ...headingFont,
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          background: isActive ? (arena ? "linear-gradient(90deg, rgba(56,116,164,0.18), transparent)" : "rgba(0,229,189,0.08)") : "transparent",
        }}
      >
        {isActive && <span className="absolute left-0 top-0 bottom-0 w-[2px]" style={{ background: arena ? (isWhiteTheme ? "#4885b4" : "#96d6ff") : TEAL }} />}
        <Icon className={cn("h-4 w-4 shrink-0", arena ? (isWhiteTheme ? "text-sky-700" : "text-sky-200") : (isActive ? "text-[#00E5BD]" : (isWhiteTheme ? "text-slate-900/45" : "text-white/30")))} />
        {children}
      </Link>
    </DropdownMenuItem>
  );
}

function SidebarNavSectionDropdowns({ groups, pathname, onItemClick, variant = "sidebar", isWhiteTheme = false, stableLabels = false, arena = false }) {
  const isHeader = variant === "header";

  if (!isHeader) {
    const activeNav = findActiveInGroups(groups, pathname);
    const anyActive = Boolean(activeNav);
    const triggerLabel = activeNav?.item.label ?? "Navigate";
    return (
      <div className="flex flex-1 flex-col px-3 py-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-[11px] uppercase tracking-[0.18em] transition-all",
                anyActive
                  ? "border-[#00E5BD]/25 bg-[#00E5BD]/10 text-white"
                  : "border-white/6 bg-white/[0.02] text-white/40 hover:border-white/10 hover:bg-white/[0.06] hover:text-white/80"
              )}
              style={{ ...headingFont, fontWeight: 600 }}
            >
              <span>{triggerLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-45" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" sideOffset={8} className={cn("z-[70] max-h-[min(70vh,28rem)] min-w-[12rem] overflow-y-auto p-1 shadow-xl", isWhiteTheme ? "text-slate-900" : "text-white")} style={getEafcDropdownStyle(isWhiteTheme)}>
            {groups.map((group, gi) => (
              <div key={group.label}>
                {gi > 0 && <DropdownMenuSeparator className="my-0.5" style={{ background: "rgba(0,229,189,0.1)" }} />}
                <DropdownMenuLabel className="px-3 py-1 text-[11px] uppercase tracking-[0.22em]" style={{ ...headingFont, fontWeight: 600, color: "rgba(0,229,189,0.5)" }}>
                  {group.label}
                </DropdownMenuLabel>
                {group.items.map((item) => (
                  <EafcNavLink key={item.path} to={item.path} onClick={onItemClick} isActive={isNavItemActive(item.path, pathname)} icon={item.icon} isWhiteTheme={isWhiteTheme}>
                    {item.label}
                  </EafcNavLink>
                ))}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  const activeHeaderGroup = arena ? findActiveInGroups(groups, pathname)?.group : null;
  return (
    <nav className="flex flex-row items-stretch gap-px shrink-0 self-stretch">
      {groups.map((group) => {
        const activeItem = findActiveNavItem(group.items, pathname);
        const anyActive = arena ? activeHeaderGroup === group : Boolean(activeItem);
        const triggerLabel = stableLabels ? group.label : (activeItem?.label ?? group.label);
        return (
          <DropdownMenu key={group.label}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn("shrink-0 flex items-center gap-1 px-3 sm:px-4 outline-none self-stretch", arena && "stage-arena-tab", arena && anyActive && "stage-arena-tab-active")}
                style={{
                  ...headingFont,
                  transition: "all 0.12s ease",
                  background: arena ? undefined : anyActive
                    ? "linear-gradient(135deg, rgba(0,229,189,0.18) 0%, rgba(0,229,189,0.08) 100%)"
                    : "rgba(255,255,255,0.025)",
                  borderBottom: arena ? "none" : anyActive ? "2px solid #00E5BD" : "2px solid rgba(255,255,255,0.07)",
                  boxShadow: arena ? undefined : anyActive ? "0 0 16px rgba(0,229,189,0.15), inset 0 1px 0 rgba(0,229,189,0.12)" : "none",
                }}
              >
                <span
                  className={cn("select-none text-[12px] sm:text-[14px] uppercase", arena ? (isWhiteTheme ? "text-slate-900/80" : "text-white/80") : (anyActive ? "text-[#00E5BD]" : (isWhiteTheme ? "text-slate-900/65" : "text-white/40")))}
                  style={{ ...headingFont, fontWeight: 600, letterSpacing: "0.14em", transition: "color 0.12s" }}
                >
                  {triggerLabel}
                </span>
                {Number(group.badge) > 0 ? (
                  <span
                    className="ml-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white"
                    aria-label={`${group.badge} unread`}
                  >
                    {Number(group.badge) > 99 ? "99+" : group.badge}
                  </span>
                ) : null}
                <ChevronDown className={cn("shrink-0 h-3 w-3", arena ? (isWhiteTheme ? "text-slate-900/45" : "text-white/45") : (anyActive ? "text-[#00E5BD]" : (isWhiteTheme ? "text-slate-900/45" : "text-white/25")))} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" sideOffset={0} className={cn("z-[70] min-w-[12.5rem] p-1 shadow-2xl", arena && "stage-arena-menu", arena && isWhiteTheme && "stage-arena-menu-light", isWhiteTheme ? "text-slate-900" : "text-white")} style={getEafcDropdownStyle(isWhiteTheme, arena)}>
              {group.items.map((item) => (
                <EafcNavLink key={item.path} to={item.path} onClick={onItemClick} isActive={isNavItemActive(item.path, pathname)} icon={item.icon} isWhiteTheme={isWhiteTheme} arena={arena}>
                  <span className="flex w-full items-center justify-between gap-2">
                    <span>{item.label}</span>
                    {Number(item.badge ?? group.badge) > 0 ? (
                      <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {Number(item.badge ?? group.badge) > 99 ? "99+" : (item.badge ?? group.badge)}
                      </span>
                    ) : null}
                  </span>
                </EafcNavLink>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      })}
    </nav>
  );
}

// Both desktop and mobile identity menus deliberately contain only logout.
// Profile/club navigation belongs in Home, regardless of account role.
function StagePlusMark({ isWhiteTheme = false }) {
  return <img src="/stage-plus-mark.png" alt="STAGE Plus" className="h-[18px] w-[46px] shrink-0 object-contain" style={isWhiteTheme ? { filter: "invert(1)" } : undefined} />;
}

function IdentityLogoutItem() {
  return (
    <DropdownMenuItem
      className="cursor-pointer gap-2 px-2 py-2.5 text-red-400 focus:bg-red-500/15 focus:text-red-300"
      style={{ ...headingFont, fontSize: 13, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}
      onClick={() => stageClient.auth.logout()}
    >
      <LogOut className="h-4 w-4 shrink-0" />
      Logout
    </DropdownMenuItem>
  );
}

function HeaderIdentityMenu({
  myPlayer,
  myClub,
  myClubId,
  accountMode,
  subscriptionTier,
  userCredits = null,
  isWhiteTheme = false,
}) {
  const canUseClubIdentity = Boolean(myClubId && myClub);
  const showAsPresident = accountMode === "club" && canUseClubIdentity;

  if (!myPlayer && !canUseClubIdentity) return null;

  const primaryLine =
    showAsPresident && myClub ? myClub.name : myPlayer?.gamertag || myClub?.name || "";

  const subLabelStyle = { fontFamily: "Anton, sans-serif", fontWeight: 600, fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: TEAL };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex shrink-0 items-center gap-2.5 text-left outline-none transition-opacity hover:opacity-95" style={{ maxWidth: 280 }}>
          <IdentityAvatar
            src={showAsPresident ? myClub?.logo_url : myPlayer?.avatar_url}
            name={showAsPresident ? myClub?.name : myPlayer?.gamertag}
            className="h-9 w-9"
            position={showAsPresident ? myClub?.logo_position : myPlayer?.avatar_position}
            zoom={showAsPresident ? myClub?.logo_zoom : myPlayer?.avatar_zoom} />
          <div className="min-w-0 flex-1">
            <p className={cn("stage-nav-identity-name truncate", isWhiteTheme ? "text-slate-900" : "text-white")} style={{ ...headingFont, fontWeight: 600, fontSize: 14, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              {primaryLine}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
              {showAsPresident && myClub ? (
                <span style={subLabelStyle}>{myClub.tag ? `[${myClub.tag}]` : "Manager"}</span>
              ) : (
                subscriptionTier === "stage_plus" && myPlayer ? (
                  <StagePlusMark isWhiteTheme={isWhiteTheme} />
                ) : (
                  <span style={subLabelStyle}>{myPlayer ? (SUBSCRIPTION_LABELS[subscriptionTier] || subscriptionTier) : "Club"}</span>
                )
              )}
              {userCredits != null ? (
                <span className="stage-nav-credits" style={{ ...subLabelStyle, color: "rgba(255,184,0,0.95)" }}>
                  {Number(userCredits).toLocaleString()} ✧
                </span>
              ) : null}
            </div>
          </div>
          <ChevronDown className={cn("h-3.5 w-3.5 shrink-0", isWhiteTheme ? "text-slate-900/55" : "text-white/40")} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className={cn("stage-arena-menu z-[80] w-56 p-1", isWhiteTheme && "stage-arena-menu-light", isWhiteTheme ? "text-slate-900" : "text-white")} style={getEafcDropdownStyle(isWhiteTheme, true)}>
        <IdentityLogoutItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Mobile primary tabs ──────────────────────────────────── */
function getMobilePrimary(accountMode, clubPath, isTournamentLimited, tournamentId) {
  if (isTournamentLimited) {
    return [
      { path: `/tournaments/${tournamentId || ""}`, icon: Trophy,       label: "Tournament" },
      { path: "/tournaments/game-day",              icon: Zap,          label: "GameDay"   },
      { path: "/tournaments/schedule",              icon: CalendarDays, label: "Schedule"   },
      { path: "/tournaments/inbox",                 icon: Inbox,        label: "Inbox"      },
    ];
  }
  if (accountMode === "club") {
    return [
      { path: "/dashboard",                 icon: LayoutDashboard, label: "Dashboard" },
      { path: "/game-day",                  icon: Zap,             label: "GameDay"   },
      { path: "/competitions",              icon: Trophy,          label: "Compete"  },
      { path: clubPath || "/clubs",         icon: Shield,          label: "Club"     },
    ];
  }
  return [
    { path: "/dashboard",                 icon: LayoutDashboard, label: "Dashboard" },
    { path: "/game-day",                  icon: Zap,             label: "GameDay"  },
    { path: "/competitions",              icon: Trophy,          label: "Compete" },
    { path: clubPath || "/clubs",         icon: Shield,          label: "Club"    },
  ];
}

const MOBILE_MORE_GROUPS_PLAYER = [
  {
    label: "Matches",
    items: [
      { path: "/schedule",        icon: CalendarDays,  label: "Schedule"      },
      { path: "/inbox",           icon: Inbox,         label: "Inbox"         },
      { path: "/notifications",   icon: Bell,          label: "Notifications" },
    ],
  },
  {
    label: "Compete",
    items: [
      { path: "/tournaments",     icon: Trophy,        label: "Tournaments"   },
      { path: "/rankings",        icon: BarChart3,     label: "Rankings"      },
    ],
  },
  {
    label: "Club",
    items: [
      { path: "/directory", icon: UsersRound, label: "STAGE Directory" },
      { path: "/free-agents",     icon: UsersRound,    label: "Free Agents"   },
      { path: "/transfer-market", icon: ArrowLeftRight, label: "Transfer Room"   },
    ],
  },
  {
    label: "Community",
    items: [
      { path: "/community",       icon: MessagesSquare, label: "Discord"       },
    ],
  },
  {
    label: "Account",
    items: [
      { path: "/profile",         icon: User,          label: "Profile"       },
      { path: "/lifestyle",       icon: Coins,           label: "Lifestyle"  },
      { path: "/store",           icon: ShoppingBag,     label: "Store"      },
      { path: "/news",            icon: Newspaper,     label: "News"          },
      { path: "/settings",        icon: Settings,      label: "Settings"      },
    ],
  },
];

function getMobileMoreGroupsPresident(clubPath) {
  return [
    {
      label: "GameDay",
      items: [
        { path: "/schedule",        icon: CalendarDays,  label: "Schedule"     },
        { path: "/inbox",           icon: Inbox,         label: "Inbox"        },
        { path: "/notifications",   icon: Bell,          label: "Notifications" },
      ],
    },
    {
      label: "Club",
      items: [
        { path: clubPath || "/clubs", icon: Shield,      label: "My Club" },
        { path: "/directory", icon: UsersRound, label: "STAGE Directory" },
        { path: "/transfer-market", icon: ArrowLeftRight, label: "Transfer Room"   },
        { path: "/contracts/create", icon: Handshake,     label: "Contracts"   },
        { path: "/lifestyle",       icon: Coins,          label: "Lifestyle"   },
      ],
    },
    {
      label: "Compete",
      items: [
        { path: "/tournaments",     icon: Trophy,         label: "Tournaments"  },
        { path: "/rankings",        icon: BarChart3,      label: "Rankings"     },
      ],
    },
    {
      label: "Account",
      items: [
        { path: "/profile",         icon: User,           label: "Profile"       },
        { path: "/news",            icon: Newspaper,      label: "News"          },
        { path: "/store",           icon: ShoppingBag,    label: "Store"         },
        { path: "/notifications",   icon: Bell,           label: "Notifications" },
        { path: "/settings",        icon: Settings,       label: "Settings"      },
      ],
    },
  ];
}

function getMobileMoreGroups(accountMode, clubPath, isTournamentLimited, _tournamentId, participantType) {
  if (isTournamentLimited) {
    const isPlayerType = participantType === "player";
    const communityItems = isPlayerType
      ? [{ path: "/tournaments/players", icon: UsersRound, label: "Players" }]
      : [{ path: "/tournaments/clubs",   icon: Shield,     label: "Clubs" }];
    communityItems.push({ path: "/tournaments/trophy", icon: Trophy, label: "Trophy" });

    const profileItems = isPlayerType
      ? [{ path: "/tournaments/profile-player", icon: User, label: "My Profile" }]
      : [{ path: "/tournaments/profile-club", icon: Shield, label: "My Club" }];
    profileItems.push({ path: "/tournaments/settings", icon: Settings, label: "Settings" });

    return [
      { label: isPlayerType ? "Players" : "Clubs", items: communityItems },
      { label: "Profile", items: profileItems },
    ];
  }
  if (accountMode === "club") return getMobileMoreGroupsPresident(clubPath);
  return MOBILE_MORE_GROUPS_PLAYER;
}

function MobileMoreSheet({ open, onClose, pathname, accountMode, clubPath, isTournamentLimited, tournamentId, participantType, transferWindowOpen }) {
  const { t } = useTranslation();
  const groups = filterTransferWindowNavGroups(
    getMobileMoreGroups(accountMode, clubPath, isTournamentLimited, tournamentId, participantType),
    transferWindowOpen
  );
  return (
    <>
      {/* backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm"
          style={{ WebkitBackdropFilter: "blur(4px)" }}
          onClick={onClose}
        />
      )}
      {/* sheet */}
      <div
        className="mobile-liquid-sheet fixed left-0 right-0 z-[91] rounded-t-3xl overflow-hidden transition-transform duration-300 ease-out"
        style={{
          bottom: 0,
          transform: open ? "translateY(0)" : "translateY(110%)",
          paddingBottom: "calc(var(--mobile-tab-h) + var(--safe-bottom))",
          maxHeight: "82vh",
        }}
      >
        {/* drag handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="mobile-liquid-handle w-10 h-1 rounded-full" />
        </div>

        <div
          className="overflow-y-auto px-4 pb-4"
          style={{ maxHeight: "calc(82vh - 60px)", WebkitOverflowScrolling: "touch" }}
        >
          {groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p
                className="text-[10px] uppercase tracking-[0.2em] mb-2 px-1"
                style={{ fontFamily: "var(--font-body)", fontWeight: 600, color: "rgba(0,229,189,0.45)" }}
              >
                {translateNavLabel(t, group.label)}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {group.items.map((item) => {
                  const isActive = isNavItemActive(item.path, pathname);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={cn(
                        "mobile-liquid-menu-tile flex flex-col items-center gap-2 rounded-2xl py-5 px-2 transition-all active:scale-95",
                        isActive && "is-active"
                      )}
                    >
                      <Icon
                        className="w-7 h-7"
                        style={{ color: isActive ? "#00E5BD" : "rgba(255,255,255,0.55)" }}
                      />
                      <span
                        className="text-[11px] text-center leading-tight"
                        style={{
                          fontFamily: "var(--font-body)",
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: isActive ? "#00E5BD" : "rgba(255,255,255,0.55)",
                        }}
                      >
                        {translateNavLabel(t, item.label)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function MobileWalkthrough({ pathname, showTrigger = true }) {
  const { t } = useTranslation();
  const guide = getMobileWalkthrough(pathname);
  const [open, setOpen] = useState(false);
  const translatedGuide = guide?.i18nKey ? t(`walkthrough.${guide.i18nKey}`) : null;
  const translatedSteps = Array.isArray(translatedGuide?.steps) ? translatedGuide.steps : guide?.steps;
  const guideLabel = translatedGuide?.label || guide?.label;
  const guideTitle = translatedGuide?.title || guide?.title;
  const totalSteps = translatedSteps?.length || 0;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const openGuide = () => { if (guide) setOpen(true); };
    window.addEventListener("stage:open-mobile-guide", openGuide);
    return () => window.removeEventListener("stage:open-mobile-guide", openGuide);
  }, [guide?.path]);

  if (!guide) return null;

  return (
    <>
      {!open && showTrigger && (
        <button
          type="button"
          className="mobile-guide-chip md:hidden fixed right-4 z-[79] inline-flex items-center gap-2 rounded-full px-3.5 py-2 active:scale-95"
          style={{ bottom: "calc(var(--mobile-tab-h) + var(--safe-bottom) + 20px)" }}
          onClick={() => setOpen(true)}
          aria-label={t("mobile.openGuide", { label: guideLabel })}
        >
          <HelpCircle className="h-4 w-4" />
          <span>{t("mobile.guide")}</span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[92] bg-black/55 backdrop-blur-sm md:hidden"
          style={{ WebkitBackdropFilter: "blur(5px)" }}
          onClick={() => setOpen(false)}
        />
      )}

      <section
        className="mobile-guide-sheet md:hidden fixed left-0 right-0 z-[93] rounded-t-3xl overflow-hidden transition-transform duration-300 ease-out"
        style={{
          bottom: 0,
          transform: open ? "translateY(0)" : "translateY(110%)",
          paddingBottom: "calc(var(--safe-bottom) + 18px)",
        }}
        aria-hidden={!open}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="mobile-liquid-handle w-10 h-1 rounded-full" />
        </div>

        <div className="px-5 pb-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="mobile-guide-kicker">{guideLabel}</p>
              <h2 className="mobile-guide-title">{guideTitle}</h2>
            </div>
            <button
              type="button"
              className="mobile-guide-icon-button h-11 w-11 shrink-0 rounded-full"
              onClick={() => setOpen(false)}
              aria-label={t("mobile.closeGuide")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mobile-guide-card mt-4 max-h-[50vh] overflow-y-auto">
            <p className="mobile-guide-step-label mb-3">{t("mobile.stepCount", { current: totalSteps, total: totalSteps })}</p>
            <ol className="space-y-3">
              {(translatedSteps || []).map((step, index) => (
                <li key={`${guide.path}-${index}`} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-black text-primary">
                    {index + 1}
                  </span>
                  <p className="mobile-guide-copy">{step}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-4">
            <button
              type="button"
              className="mobile-guide-primary w-full rounded-2xl"
              onClick={() => setOpen(false)}
            >
              {t("mobile.done")}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function MobileBottomBar(props) {
  return props.isTournamentLimited ? <TournamentMobileBottomBar {...props} /> : <MobileArenaBottomBar {...props} />;
}

function MobileArenaBottomBar({ pathname, myPlayer, myClub, accountMode, notifCount, transferWindowOpen }) {
  const { t } = useTranslation();
  const [openGroup, setOpenGroup] = useState(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const { totalUnread: chatUnreadTotal } = useChatNotifications();
  const clubPath = myClub?.id ? `/clubs/${myClub.id}` : null;
  const source = accountMode === "club" ? getPresidentGroups(t, clubPath, Boolean(myPlayer)) : getPlayerGroups(t, clubPath);
  const itemsFor = path => source.find(group => group.items.some(item => item.path === path))?.items || [];
  const market = itemsFor("/transfer-market").filter(item => item.path !== "/lifestyle");
  if (myPlayer && !market.some(item => item.path === "/free-agents")) market.push({ path: "/free-agents", icon: UsersRound, label: t("nav.freeAgents") });
  if (accountMode === "club") market.push({ path: "/contracts/create", icon: Handshake, label: "Contracts" });
  const discover = [...itemsFor("/store"), { path: "/lifestyle", icon: Coins, label: t("nav.lifestyle") }];
  const groups = filterTransferWindowNavGroups([
    { id: "home", label: t("nav.home"), icon: Home, items: itemsFor("/dashboard") },
    { id: "compete", label: t("nav.compete"), icon: Trophy, items: itemsFor("/game-day") },
    { id: "market", label: t("nav.market"), icon: ArrowLeftRight, items: market },
    { id: "discover", label: t("nav.discover"), icon: Compass, items: discover },
    { id: "more", label: t("nav.more"), icon: Menu, items: [
      { path: "/notifications", icon: Bell, label: t("nav.notifications") },
      { path: "/settings", icon: Settings, label: t("nav.settings") },
    ] },
  ], transferWindowOpen);
  const activeGroup = findActiveInGroups(groups, pathname)?.group.id;

  useEffect(() => { setOpenGroup(null); }, [pathname]);


  function showGuide() {
    setOpenGroup(null);
    if (getMobileWalkthrough(pathname)) window.dispatchEvent(new Event("stage:open-mobile-guide"));
    else setTutorialOpen(true);
  }

  return (
    <>
      <TutorialPopup open={tutorialOpen} onClose={() => setTutorialOpen(false)} intent={readAccountIntent()} />
      <nav className="mobile-arena-nav md:hidden" aria-label="Main navigation">
        {groups.map(group => {
          const Icon = group.icon;
          const badge = group.id === "more" ? notifCount : group.id === "compete" ? chatUnreadTotal : 0;
          const selected = openGroup ? openGroup === group.id : activeGroup === group.id;
          return (
            <DropdownMenu key={group.id} modal={false} open={openGroup === group.id} onOpenChange={open => setOpenGroup(current => open ? group.id : current === group.id ? null : current)}>
              <DropdownMenuTrigger asChild>
                <button type="button" className={cn("mobile-arena-tab", selected && "is-active")} aria-label={group.label} aria-current={activeGroup === group.id ? "true" : undefined}>
                  <span className="mobile-arena-icon"><Icon aria-hidden="true" />{badge > 0 && <span className="mobile-arena-badge" aria-label={`${badge} unread`}>{badge > 9 ? "9+" : badge}</span>}</span>
                  <span>{group.label}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="center" sideOffset={12} collisionPadding={12} className="mobile-arena-menu" aria-label={group.label}>
                <DropdownMenuLabel className="mobile-arena-menu-title">{group.label}</DropdownMenuLabel>
                {group.items.map(item => {
                  const ItemIcon = item.icon;
                  return (
                    <DropdownMenuItem key={item.path} asChild className="mobile-arena-menu-item">
                      <Link to={item.path} onClick={() => setOpenGroup(null)} aria-current={isNavItemActive(item.path, pathname) ? "page" : undefined}>
                        <ItemIcon aria-hidden="true" /><span>{item.label}</span>
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
                {group.id === "more" && <DropdownMenuItem className="mobile-arena-menu-item" onSelect={showGuide}><HelpCircle aria-hidden="true" /><span>Help / {t("mobile.guide")}</span></DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
      </nav>
    </>
  );
}

function TournamentMobileBottomBar({ pathname, myPlayer: _myPlayer, myClub, accountMode, notifCount, isTournamentLimited, tournamentId, participantType, transferWindowOpen }) {
  const { t } = useTranslation();
  const [moreOpen, setMoreOpen] = useState(false);
  const { totalUnread: chatUnreadTotal } = useChatNotifications();

  // Visiting GameDay is not reading every conversation. The open chat marks
  // only its own channel read, so opponent messages remain discoverable.
  const clubPath = myClub?.id ? `/clubs/${myClub.id}` : null;
  const primaryTabs = getMobilePrimary(accountMode, clubPath, isTournamentLimited, tournamentId);
  const moreGroups = filterTransferWindowNavGroups(
    getMobileMoreGroups(accountMode, clubPath, isTournamentLimited, tournamentId, participantType),
    transferWindowOpen
  );
  const primaryActive = primaryTabs.find((t) => isNavItemActive(t.path, pathname));
  const moreActive = findActiveInGroups(moreGroups, pathname);
  const inMore = !primaryActive && Boolean(moreActive);
  const moreLabel = "More";
  return (
    <>
      <MobileMoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        pathname={pathname}
        accountMode={accountMode}
        clubPath={clubPath}
        isTournamentLimited={isTournamentLimited}
        tournamentId={tournamentId}
        participantType={participantType}
        transferWindowOpen={transferWindowOpen}
      />

      <nav
        className="mobile-liquid-nav fixed left-0 right-0 bottom-0 z-[80] md:hidden flex items-end"
        style={{
          paddingBottom: "var(--safe-bottom)",
        }}
      >
        <div className="mobile-liquid-bar flex w-full">
          {primaryTabs.map((tab) => {
            const isActive = isNavItemActive(tab.path, pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  "mobile-liquid-tab flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-all active:scale-95",
                  isActive && "is-active"
                )}
                style={{ minHeight: "var(--mobile-tab-h)" }}
                onClick={() => setMoreOpen(false)}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    className="w-[22px] h-[22px] transition-colors"
                    style={{ color: isActive ? "#00E5BD" : "rgba(255,255,255,0.38)" }}
                  />
                  {isActive && (
                    <span
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                      style={{ background: "#00E5BD", boxShadow: "0 0 6px #00E5BD" }}
                    />
                  )}
                  {tab.path === "/game-day" && chatUnreadTotal > 0 && (
                    <span
                      aria-label={`${chatUnreadTotal} unread chat messages`}
                      className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] rounded-full flex items-center justify-center text-[8px] font-bold"
                      style={{ background: "#ff4757", color: "#fff", padding: "0 3px" }}
                    >
                      {chatUnreadTotal > 9 ? "9+" : chatUnreadTotal}
                    </span>
                  )}
                </div>
                <span
                  className="text-[9px] transition-colors"
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: isActive ? "#00E5BD" : "rgba(255,255,255,0.3)",
                  }}
                >
                  {translateNavLabel(t, tab.label)}
                </span>
              </Link>
            );
          })}

          {/* More */}
          <button
            onClick={() => setMoreOpen((v) => !v)}
            className={cn(
              "mobile-liquid-tab flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-all active:scale-95",
              (moreOpen || inMore) && "is-active"
            )}
            style={{ minHeight: "var(--mobile-tab-h)" }}
          >
            <div className="relative">
              <div
                className="w-[22px] h-[22px] flex flex-col items-center justify-center gap-[3px]"
              >
                {[0,1,2].map((i) => (
                  <span
                    key={i}
                    className="block rounded-full transition-all"
                    style={{
                      width: moreOpen ? (i === 1 ? 14 : 10) : 14,
                      height: 2,
                      background: (moreOpen || inMore) ? "#00E5BD" : "rgba(255,255,255,0.38)",
                    }}
                  />
                ))}
              </div>
              {notifCount > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] rounded-full flex items-center justify-center text-[8px] font-bold"
                  style={{ background: "#ff4757", color: "#fff", padding: "0 3px" }}
                >
                  {notifCount > 9 ? "9+" : notifCount}
                </span>
              )}
            </div>
            <span
              className="text-[9px] transition-colors"
              style={{
                fontFamily: "var(--font-body)",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: (moreOpen || inMore) ? "#00E5BD" : "rgba(255,255,255,0.3)",
              }}
            >
              {translateNavLabel(t, moreLabel)}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}

const ADMIN_MOBILE_PRIMARY = [
  { path: "/admin", icon: ShieldAlert, label: "Dash" },
  { path: "/admin/tournaments", icon: Trophy, label: "Tournois" },
  { path: "/admin/gameday", icon: CalendarDays, label: "GameDay" },
  { path: "/admin/players", icon: UsersRound, label: "Players" },
];

const ADMIN_MOBILE_MORE_GROUPS = [
  {
    label: "Operations",
    items: [
      { path: "/admin/clubs", icon: Shield, label: "Clubs" },
      { path: "/admin/transfers", icon: ArrowLeftRight, label: "Transfer Room" },
    ],
  },
  {
    label: "Competition Systems",
    items: [
      { path: "/admin/leagues", icon: Globe2, label: "Regional Leagues" },
      { path: "/admin/gost", icon: Star, label: "GOST" },
      { path: "/admin/international-tournaments", icon: Globe2, label: "International" },
      { path: "/admin/rankings", icon: BarChart3, label: "Rankings" },
      { path: "/admin/analytics", icon: Activity, label: "Analytics" },
    ],
  },
  {
    label: "Content",
    items: [
      { path: "/admin/news", icon: Newspaper, label: "News" },
      { path: "/admin/the-stands", icon: Newspaper, label: "The Stands" },
      { path: "/admin/discord", icon: MessagesSquare, label: "Discord" },
      { path: "/admin/store", icon: ShoppingBag, label: "Store" },
      { path: "/admin/lifestyles", icon: Coins, label: "Lifestyle" },
    ],
  },
  {
    label: "System",
    items: [
      { path: "/admin/trophies", icon: Trophy, label: "Trophies" },
      { path: "/admin/rewards", icon: Star, label: "Rewards" },
      { path: "/admin/home", icon: Palette, label: "Home Page" },
      { path: "/admin/landing", icon: Palette, label: "Landing Page" },
      { path: "/community", icon: MessagesSquare, label: "Discord" },
    ],
  },
];

function AdminMobileMoreSheet({ open, onClose, pathname }) {
  const groups = ADMIN_MOBILE_MORE_GROUPS;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm md:hidden"
          style={{ WebkitBackdropFilter: "blur(4px)" }}
          onClick={onClose}
        />
      )}
      <div
        className="mobile-liquid-sheet mobile-liquid-sheet-admin fixed left-0 right-0 z-[91] rounded-t-3xl overflow-hidden transition-transform duration-300 ease-out md:hidden"
        style={{
          bottom: 0,
          transform: open ? "translateY(0)" : "translateY(110%)",
          paddingBottom: "calc(var(--mobile-tab-h) + var(--safe-bottom))",
          maxHeight: "82vh",
        }}
      >
        <div className="flex justify-center pt-3 pb-2">
          <div className="mobile-liquid-handle w-10 h-1 rounded-full" />
        </div>

        <div
          className="overflow-y-auto px-4 pb-4"
          style={{ maxHeight: "calc(82vh - 60px)", WebkitOverflowScrolling: "touch" }}
        >
          {groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p
                className="text-[10px] uppercase tracking-[0.2em] mb-2 px-1"
                style={{ fontFamily: "var(--font-body)", fontWeight: 600, color: "rgba(248,113,113,0.68)" }}
              >
                {group.label}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {group.items.map((item) => {
                  const isActive = isNavItemActive(item.path, pathname);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={cn(
                        "mobile-liquid-menu-tile flex flex-col items-center gap-2 rounded-2xl py-5 px-2 transition-all active:scale-95",
                        isActive && "is-active"
                      )}
                    >
                      <Icon
                        className="w-7 h-7"
                        style={{ color: isActive ? "#f87171" : "rgba(255,255,255,0.58)" }}
                      />
                      <span
                        className="text-[11px] text-center leading-tight"
                        style={{
                          fontFamily: "var(--font-body)",
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: isActive ? "#f87171" : "rgba(255,255,255,0.58)",
                        }}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function AdminMobileBottomBar({ pathname }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const primaryActive = ADMIN_MOBILE_PRIMARY.find((t) => isNavItemActive(t.path, pathname));
  const moreActive = findActiveInGroups(ADMIN_MOBILE_MORE_GROUPS, pathname);
  const inMore = !primaryActive && Boolean(moreActive);
  const moreLabel = inMore ? moreActive.item.label : "More";

  return (
    <>
      <AdminMobileMoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        pathname={pathname}
      />

      <nav
        className="mobile-liquid-nav mobile-liquid-nav-admin fixed left-0 right-0 bottom-0 z-[80] md:hidden flex items-end"
        style={{
          paddingBottom: "var(--safe-bottom)",
        }}
      >
        <div className="mobile-liquid-bar flex w-full">
          {ADMIN_MOBILE_PRIMARY.map((tab) => {
            const isActive = isNavItemActive(tab.path, pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  "mobile-liquid-tab flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-all active:scale-95",
                  isActive && "is-active"
                )}
                style={{ minHeight: "var(--mobile-tab-h)" }}
                onClick={() => setMoreOpen(false)}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    className="w-[22px] h-[22px] transition-colors"
                    style={{ color: isActive ? "#f87171" : "rgba(255,255,255,0.38)" }}
                  />
                  {isActive && (
                    <span
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                      style={{ background: "#f87171", boxShadow: "0 0 6px #f87171" }}
                    />
                  )}
                </div>
                <span
                  className="text-[9px] transition-colors"
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: isActive ? "#f87171" : "rgba(255,255,255,0.3)",
                  }}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={cn(
              "mobile-liquid-tab flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-all active:scale-95",
              (moreOpen || inMore) && "is-active"
            )}
            style={{ minHeight: "var(--mobile-tab-h)" }}
          >
            <div className="w-[22px] h-[22px] flex flex-col items-center justify-center gap-[3px]">
              {[0,1,2].map((i) => (
                <span
                  key={i}
                  className="block rounded-full transition-all"
                  style={{
                    width: moreOpen ? (i === 1 ? 14 : 10) : 14,
                    height: 2,
                    background: (moreOpen || inMore) ? "#f87171" : "rgba(255,255,255,0.38)",
                  }}
                />
              ))}
            </div>
            <span
              className="text-[9px] transition-colors"
              style={{
                fontFamily: "var(--font-body)",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: (moreOpen || inMore) ? "#f87171" : "rgba(255,255,255,0.3)",
              }}
            >
              {moreLabel}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}

function MobileTopBar({ myPlayer, myClub, presidentClub, accountMode, theme, setTheme, pathname, isAdmin }) {
  const navigate = useNavigate();
  const takeoverId = typeof window !== "undefined" ? localStorage.getItem("admin_takeover_club_id") : null;
  const showAdminTakeoverExit = isAdmin && takeoverId && pathname && !pathname.startsWith("/admin");

  return (
    <header
      className="mobile-liquid-topbar md:hidden relative z-50 shrink-0 flex items-center justify-between px-4 gap-3"
      style={{
        paddingTop: "calc(var(--safe-top) + 10px)",
        paddingBottom: 10,
        position: "relative",
      }}
    >
      <MobileHeaderIdentity
        myPlayer={myPlayer}
        myClub={myClub}
        presidentClub={presidentClub}
        accountMode={accountMode}
      />

      <div className="flex items-center gap-1 shrink-0">
        <MobileThemeButton theme={theme} setTheme={setTheme} />

        <NotificationBell />

        <Link
          to="/settings"
          aria-label="Settings"
          title="Settings"
          className="mobile-liquid-icon-button w-11 h-11 flex items-center justify-center rounded-full outline-none"
          style={{
            color: isNavItemActive("/settings", pathname) ? TEAL : "rgba(255,255,255,0.7)",
          }}
        >
          <Settings className="w-[18px] h-[18px]" />
        </Link>

        {showAdminTakeoverExit ? (
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("admin_takeover_club_id");
              localStorage.setItem("stage_admin_effective_role_id", "0");
              navigate("/admin");
            }}
            className="ml-0.5 flex items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-500/10 px-2 py-1"
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 600,
              fontSize: 9,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#fbbf24",
            }}
            title="Admin takeover — back to Admin panel"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            Admin
          </button>
        ) : null}
      </div>
    </header>
  );
}

function MobileThemeButton({ theme, setTheme }) {
  const current = THEMES.find((t) => t.id === theme) || THEMES[0];
  const Icon = current.icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="mobile-liquid-icon-button w-11 h-11 flex items-center justify-center rounded-full outline-none"
          aria-label="Theme"
        >
          <Icon className="w-[18px] h-[18px] text-white/70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="z-[90] w-44 p-1 text-white"
        style={getEafcDropdownStyle(false)}
      >
        <DropdownMenuLabel
          className="px-2 py-1.5 text-[11px] uppercase tracking-[0.22em]"
          style={{ ...headingFont, fontWeight: 600, color: "rgba(0,229,189,0.5)" }}
        >
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {SELECTABLE_THEMES.map((t) => {
            const ThemeIcon = t.icon;
            return (
              <DropdownMenuRadioItem
                key={t.id}
                value={t.id}
                className="stage-nav-theme cursor-pointer gap-2 py-2 text-white/80 focus:bg-white/10 focus:text-white"
                style={{ ...headingFont, fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}
              >
                <ThemeIcon className="h-3.5 w-3.5 shrink-0 text-[#00E5BD]" />
                {t.label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileHeaderIdentity({ myPlayer, myClub, presidentClub, accountMode }) {
  const showAsPresident = accountMode === "club" && Boolean(presidentClub?.id);
  const displayName =
    showAsPresident && presidentClub
      ? presidentClub.name
      : myPlayer?.gamertag || myClub?.name || "Player";

  const identityButton = (
    <div className="flex items-center gap-2.5 min-w-0 text-left">
      <IdentityAvatar
        src={showAsPresident ? presidentClub?.logo_url : myPlayer?.avatar_url}
        name={displayName} className="h-9 w-9"
        position={showAsPresident ? presidentClub?.logo_position : myPlayer?.avatar_position}
        zoom={showAsPresident ? presidentClub?.logo_zoom : myPlayer?.avatar_zoom} />
      <div className="min-w-0">
        <p
          className="stage-nav-identity-name truncate text-white"
          style={{ ...headingFont, fontWeight: 600, fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase" }}
        >
          {displayName}
        </p>
        {showAsPresident && presidentClub?.tag ? (
          <p className="text-[10px] text-amber-400/80 font-bold uppercase tracking-wider truncate">[{presidentClub.tag}]</p>
        ) : null}
      </div>
    </div>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="min-w-0 flex-1 outline-none">
          {identityButton}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="z-[90] w-52 p-1 text-white"
        style={getEafcDropdownStyle(false)}
      >
        <IdentityLogoutItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AdminMobileTopBar({ pathname, theme, setTheme }) {
  const { t } = useTranslation();
  const adminGroups = getAdminGroups(t);
  const activeNav = findActiveInGroups(adminGroups, pathname);
  const headerTitle = activeNav?.item.label ?? t("admin.shell.title");

  const adminTabs = [
    { path: "/admin", label: t("admin.shell.dash"), icon: ShieldAlert },
    { path: "/admin/players", label: t("admin.nav.players"), icon: UsersRound },
    { path: "/admin/clubs", label: t("admin.nav.clubs"), icon: Shield },
    { path: "/admin/transfers", label: t("admin.nav.transfers"), icon: ArrowLeftRight },
  ];

  return (
    <header
      className="mobile-liquid-topbar mobile-liquid-topbar-admin md:hidden relative z-50 shrink-0"
      style={{
        paddingTop: "calc(var(--safe-top) + 8px)",
        paddingBottom: 8,
      }}
    >
      <div className="flex items-center justify-between px-3">
        <Link to="/admin" className="flex items-center gap-2">
          <img src={LogoImg} alt="STAGE" className="h-8 w-auto object-contain" />
          <span
            className="text-[10px] uppercase truncate max-w-[9rem]"
            style={{ ...headingFont, fontWeight: 600, letterSpacing: "0.16em", color: "#f87171" }}
          >
            {headerTitle}
          </span>
        </Link>
        <div className="flex items-center gap-0.5">
          <NotificationBell />
          <Link
            to="/admin"
            aria-label={t("admin.shell.adminHome")}
            title={t("admin.shell.adminHome")}
            className="mobile-liquid-icon-button inline-flex items-center justify-center w-11 h-11 rounded-lg"
            style={{ color: isNavItemActive("/admin", pathname) ? TEAL : "rgba(255,255,255,0.6)" }}
          >
            <Home className="w-4 h-4" />
          </Link>
          <Link
            to="/settings"
            aria-label="Settings"
            title="Settings"
            className="mobile-liquid-icon-button inline-flex items-center justify-center w-11 h-11 rounded-lg"
            style={{ color: isNavItemActive("/settings", pathname) ? TEAL : "rgba(255,255,255,0.6)" }}
          >
            <Settings className="w-4 h-4" />
          </Link>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            aria-label="Theme"
            className="stage-nav-theme bg-transparent outline-none border border-white/10 rounded-lg px-3 h-11 min-h-[44px] text-[11px] uppercase appearance-none cursor-pointer"
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "rgba(255,255,255,0.7)",
              background: "rgba(255,255,255,0.04)",
            }}
          >
            {SELECTABLE_THEMES.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#080f1c] text-white normal-case">{t.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-2 px-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center gap-1.5 min-w-max">
          {adminTabs.map((tab) => {
            const isActive = isNavItemActive(tab.path, pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                style={{
                  background: isActive ? "rgba(248,113,113,0.14)" : "rgba(255,255,255,0.04)",
                  border: isActive ? "1px solid rgba(248,113,113,0.35)" : "1px solid rgba(255,255,255,0.08)",
                  color: isActive ? "#f87171" : "rgba(255,255,255,0.55)",
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                <span style={{ ...headingFont, fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}

/* ── layout ────────────────────────────────────────────────── */
export default function Layout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { t } = useTranslation();
  const { user: authContextUser } = useAuth();
  const { offersAvailable: transferWindowOpen } = useTransferWindowStatus();
  const [isAdmin,          setIsAdmin]          = useState(false);
  const [authUser,         setAuthUser]         = useState(null);
  const [currentUserId,    setCurrentUserId]    = useState(null);
  const [takeoverClubName, setTakeoverClubName] = useState(null);
  const [, setMyClubId] = useState(null);
  const [tournamentParticipantType, setTournamentParticipantType] = useState(null);
  const [myClub,           setMyClub]           = useState(null);
  const [myPlayerClub,     setMyPlayerClub]     = useState(null);
  const [myPlayer,         setMyPlayer]         = useState(null);
  const [subscriptionTier, setSubscriptionTier] = useState("free");
  const [accountMode,      setAccountMode]      = useState(() => localStorage.getItem("stage-account-mode") || "player");
  const [accountIntent,    setAccountIntent]    = useState("player");
  const [theme,            setTheme]            = useState(readStoredTheme);
  const redNotifications = theme === 'theme-red' && /^\/notifications\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-notifications', redNotifications);
    return () => document.body.classList.remove('stage-red-notifications');
  }, [redNotifications]);
  const redSettings = theme === 'theme-red' && /^\/settings\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-settings', redSettings);
    return () => document.body.classList.remove('stage-red-settings');
  }, [redSettings]);
  const redNews = theme === 'theme-red' && /^\/news\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-news', redNews);
    return () => document.body.classList.remove('stage-red-news');
  }, [redNews]);
  const redStore = theme === 'theme-red' && /^\/store\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-store', redStore);
    return () => document.body.classList.remove('stage-red-store');
  }, [redStore]);
  const redDiscord = theme === 'theme-red' && /^\/community\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-discord', redDiscord);
    return () => document.body.classList.remove('stage-red-discord');
  }, [redDiscord]);
  const redStands = theme === 'theme-red' && /^\/the-stands\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-stands', redStands);
    return () => document.body.classList.remove('stage-red-stands');
  }, [redStands]);
  const redLifestyle = theme === 'theme-red' && /^\/lifestyle\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-lifestyle', redLifestyle);
    return () => document.body.classList.remove('stage-red-lifestyle');
  }, [redLifestyle]);
  const redTransferRoom = theme === 'theme-red' && /^\/transfer-market\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-transfer', redTransferRoom);
    return () => document.body.classList.remove('stage-red-transfer');
  }, [redTransferRoom]);
  const redDirectory = theme === 'theme-red' && /^\/directory\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-directory', redDirectory);
    return () => document.body.classList.remove('stage-red-directory');
  }, [redDirectory]);
  const redRankings = theme === 'theme-red' && /^\/rankings\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-rankings', redRankings);
    return () => document.body.classList.remove('stage-red-rankings');
  }, [redRankings]);
  const redTournaments = theme === 'theme-red' && /^\/tournaments(?:\/(?!inbox(?:\/|$)|schedule(?:\/|$)|game-day(?:\/|$)|profile-player(?:\/|$)|players(?:\/|$)|clubs(?:\/|$)|trophy(?:\/|$)|profile-club(?:\/|$)|settings(?:\/|$))[^/]+(?:\/(?:clubs|players))?)?\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-tournaments', redTournaments);
    return () => document.body.classList.remove('stage-red-tournaments');
  }, [redTournaments]);
  const redRegional = theme === 'theme-red' && /^\/(?:leagues(?:\/[^/]+)?|regional-cups)\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-regional', redRegional);
    return () => document.body.classList.remove('stage-red-regional');
  }, [redRegional]);
  const redGost = theme === 'theme-red' && /^\/competitions(?:\/[^/]+)?\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-gost', redGost);
    return () => document.body.classList.remove('stage-red-gost');
  }, [redGost]);
  const redGameDay = theme === 'theme-red' && /^\/game-day\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-gameday', redGameDay);
    return () => document.body.classList.remove('stage-red-gameday');
  }, [redGameDay]);
  const redSchedule = theme === 'theme-red' && /^\/schedule\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-schedule', redSchedule);
    return () => document.body.classList.remove('stage-red-schedule');
  }, [redSchedule]);
  const redInbox = theme === 'theme-red' && /^\/inbox\/?$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-inbox', redInbox);
    return () => document.body.classList.remove('stage-red-inbox');
  }, [redInbox]);
  const redProfiles = theme === 'theme-red' && /^\/(?:profile\/?|players\/[^/]+\/?|clubs\/[^/]+\/?)$/.test(location.pathname);
  useEffect(() => {
    document.body.classList.toggle('stage-red-profiles', redProfiles);
    return () => document.body.classList.remove('stage-red-profiles');
  }, [redProfiles]);
  const redHome = theme === 'theme-red' && ['/', '/home'].includes(location.pathname.replace(/\/$/, '') || '/');
  useEffect(() => {
    document.body.classList.toggle('stage-navigation-red', theme === 'theme-red');
    document.documentElement.classList.toggle('stage-red-home', redHome);
    return () => { document.body.classList.remove('stage-navigation-red'); document.documentElement.classList.remove('stage-red-home'); };
  }, [redHome, theme]);
  const purpleHome = theme === 'theme-purple' && ['/', '/home'].includes(location.pathname.replace(/\/$/, '') || '/');
  useEffect(() => {
    document.body.classList.toggle('stage-navigation-purple', theme === 'theme-purple');
    document.documentElement.classList.toggle('stage-purple-home', purpleHome);
    return () => {
      document.body.classList.remove('stage-navigation-purple');
      document.documentElement.classList.remove('stage-purple-home');
    };
  }, [purpleHome, theme]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showClubModal,    setShowClubModal]    = useState(false);
  const [notifCount,       setNotifCount]       = useState(0);
  const [adminMailUnread,  setAdminMailUnread]  = useState(0);
  const fullBleedProfileRoute = isFullBleedRoute(location.pathname);
  const canPromptForClubOnboarding = isPresidentAccountIntent(accountIntent);
  const myPresidentClubId = myClub?.id || null;

  const switchMode = useCallback((mode) => {
    localStorage.setItem("stage-account-mode", mode);
    setAccountMode(mode);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    THEMES.forEach(t => root.classList.remove(t.id));
    root.classList.add(theme);
    const dark = ["theme-dark", "theme-red", "theme-purple", "theme-video"].includes(theme);
    dark ? root.classList.add("dark") : root.classList.remove("dark");
    localStorage.setItem("stage-theme", theme);
  }, [theme]);

  useEffect(() => {
    (async () => {
      if (!await stageClient.auth.isAuthenticated()) return;
      const u = await stageClient.auth.me();
      setAuthUser(u);
      if (isAppAdminUser(u)) setIsAdmin(true);
    })();
  }, []);

  /** Leaving takeover context: any navigation into the admin panel clears club takeover. */
  useEffect(() => {
    if (!location.pathname.startsWith("/admin")) return;
    if (localStorage.getItem("admin_takeover_club_id")) {
      localStorage.removeItem("admin_takeover_club_id");
    }
    localStorage.setItem("stage_admin_effective_role_id", "0");
  }, [location.pathname]);

  useEffect(() => {
    const tid = localStorage.getItem("admin_takeover_club_id");
    if (tid && isAdmin && (location.pathname === `/clubs/${tid}` || location.pathname.startsWith(`/clubs/${tid}/`))) {
      localStorage.setItem("stage-account-mode", "club");
      setAccountMode("club");
    }
  }, [isAdmin, location.pathname]);

  useEffect(() => {
    const id = localStorage.getItem("admin_takeover_club_id");
    if (!id || !isAdmin || location.pathname.startsWith("/admin")) {
      setTakeoverClubName(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const rows = await stageClient.entities.Club.filter({ id }, null, 1).catch(() => []);
      if (!cancelled) setTakeoverClubName(rows[0]?.name || null);
    })();
    return () => { cancelled = true; };
  }, [isAdmin, location.pathname]);

  useEffect(() => {
    (async () => {
      if (!await stageClient.auth.isAuthenticated()) return;
      const { user: u, player: p, club: c, presidentClub } = await resolveMyPlayerAndClub();
      if (!u) return;
      setCurrentUserId(u.id || null);
      const activePresidentClub = presidentClub || null;
      // The stored intent lives in localStorage, so it is missing on a new device,
      // in a private window, or after clearing site data — and it then defaults to
      // "player". An account that genuinely holds both identities must not lose
      // the role switcher because of that, so what the account *is* wins over what
      // it once said it wanted, and the stored value is healed to match.
      const storedIntent = readAccountIntent(u.id);
      const hasBothIdentities = Boolean(p?.id && activePresidentClub?.id);
      const effectiveIntent = hasBothIdentities ? "both" : storedIntent;
      setAccountIntent(effectiveIntent);
      if (effectiveIntent !== storedIntent) writeAccountIntent(effectiveIntent, u.id);

      // President club identity. Player club membership is tracked separately.
      if (activePresidentClub?.id) {
        setMyClubId(activePresidentClub.id);
        setMyClub(activePresidentClub);
        try { localStorage.setItem("stage_club_id", activePresidentClub.id); } catch { /* ignore */ }
      } else {
        setMyClubId(null);
        setMyClub(null);
        try {
          if (c?.id) localStorage.setItem("stage_club_id", c.id);
          else localStorage.removeItem("stage_club_id");
        } catch { /* ignore */ }
      }
      setMyPlayerClub(c || null);

      // Player
      if (!p) return;
      setMyPlayer(p);
      setSubscriptionTier(normalizeSubscriptionTier(p.subscription));
      // Fire-and-forget: pay any pending weekly salary on app load
      processPlayerSalary(p).catch(() => {});
      if (!p.gamertag) {
        localStorage.removeItem("profile-completed");
        setShowProfileModal(true);
      } else {
        localStorage.setItem("profile-completed", "true");
        // Only President / Player+President onboarding may ask the user to create or join a club.
        if (!activePresidentClub?.id && isPresidentAccountIntent(storedIntent)) {
          setShowClubModal(true);
        }
      }
    })();
  }, []);

  const canUsePresidentMode = Boolean(myPresidentClubId) && isPresidentAccountIntent(accountIntent);
  const effectiveAccountMode = canUsePresidentMode && accountMode === "club" ? "club" : "player";

  useEffect(() => {
    if (accountMode === "club" && !canUsePresidentMode) switchMode("player");
    if (!myPlayer && canUsePresidentMode && accountMode !== "club") switchMode("club");
  }, [accountMode, canUsePresidentMode, myPlayer, switchMode]);

  const isVideoTheme = theme === "theme-video" || theme === "theme-white";
  const isWhiteTheme = theme === "theme-white";
  const isLiveDark = theme === "theme-video";
  const [liveDarkBgUrl, setLiveDarkBgUrl] = useState(() =>
    typeof window !== "undefined" ? getLiveDarkBackgroundUrl() : null
  );
  const [liveDarkFx, setLiveDarkFxState] = useState(() =>
    typeof window !== "undefined" ? getLiveDarkFx() : { blur: 0, overlay: 0.45 }
  );

  useEffect(() => {
    if (!isLiveDark) return undefined;
    const refresh = () => {
      setLiveDarkBgUrl(getLiveDarkBackgroundUrl());
      setLiveDarkFxState(getLiveDarkFx());
    };
    refresh();
    window.addEventListener(LIVE_DARK_BG_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(LIVE_DARK_BG_CHANGE_EVENT, refresh);
  }, [isLiveDark]);
  const showAdminHeader = shouldShowAdminHeader(location.pathname, authUser, isAdmin);
  const adminTakeoverClubId =
    typeof window !== "undefined" ? localStorage.getItem("admin_takeover_club_id") : null;
  const showAdminTakeoverChip =
    isAdmin && adminTakeoverClubId && !showAdminHeader;
  const presidentClubPath = myPresidentClubId ? `/clubs/${myPresidentClubId}` : null;
  const playerClubPath = myPlayerClub?.id ? `/clubs/${myPlayerClub.id}` : null;
  const clubPath =
    (effectiveAccountMode === "club" ? presidentClubPath : playerClubPath)
    || presidentClubPath
    || playerClubPath;
  const mobileClubIdentity = effectiveAccountMode === "club" ? myClub : (myPlayerClub || myClub);
  const effectiveUser = authContextUser || authUser;
  const isTournamentLimited = effectiveUser?.access_mode === "tournament_limited";
  const limitedTournamentId = effectiveUser?.limited_tournament_id;

  useEffect(() => {
    if (!isTournamentLimited || !limitedTournamentId) return;
    stageClient.entities.Tournament.get(limitedTournamentId)
      .then(t => setTournamentParticipantType(t?.participant_type || "club"))
      .catch(() => setTournamentParticipantType("club"));
  }, [isTournamentLimited, limitedTournamentId]);

  const tournamentLimitedGroups = getTournamentLimitedGroups(t, limitedTournamentId, tournamentParticipantType);
  const playerGroups = filterTransferWindowNavGroups(getPlayerGroups(t, clubPath), transferWindowOpen);
  const presidentGroups = filterTransferWindowNavGroups(
    getPresidentGroups(t, clubPath, Boolean(myPlayer)),
    transferWindowOpen
  );
  const adminGroups = getAdminGroups(t);
  const adminGroupsWithBadges = adminGroups.map((group) => (
    group.id === "mail" && adminMailUnread > 0
      ? { ...group, badge: adminMailUnread }
      : group
  ));
  const transferWindowIndicator = getTransferWindowIndicatorLabel(transferWindowOpen);
  const headerNavGroups = showAdminHeader
    ? adminGroupsWithBadges
    : isTournamentLimited
      ? tournamentLimitedGroups
      : (effectiveAccountMode === "club" ? presidentGroups : playerGroups);

  useEffect(() => {
    if (!isAdmin) {
      setAdminMailUnread(0);
      return undefined;
    }
    let stopped = false;
    let statusTimer = null;
    let syncTimer = null;

    async function refreshMailBadge() {
      try {
        const res = await stageClient.http.get("/admin-mail/status");
        if (!stopped) setAdminMailUnread(Number(res?.unread || 0));
      } catch {
        if (!stopped) setAdminMailUnread(0);
      }
    }

    async function syncInboxMail() {
      try {
        await stageClient.http.post("/admin-mail/sync", {});
      } catch {
        // endpoint may not be deployed yet
      }
      await refreshMailBadge();
    }

    void syncInboxMail();
    statusTimer = window.setInterval(refreshMailBadge, 30000);
    syncTimer = window.setInterval(syncInboxMail, 120000);

    const onMailChanged = () => { void refreshMailBadge(); };
    window.addEventListener("stage:admin-mail-changed", onMailChanged);

    return () => {
      stopped = true;
      if (statusTimer) window.clearInterval(statusTimer);
      if (syncTimer) window.clearInterval(syncTimer);
      window.removeEventListener("stage:admin-mail-changed", onMailChanged);
    };
  }, [isAdmin]);

  useEffect(() => {
    let stopped = false;
    let userEmail = null;
    async function refreshNotifications() {
      const u = await stageClient.auth.me().catch(() => null);
      if (!u || stopped) return;
      userEmail = u.email;
      const notifs = await stageClient.entities.Notification
        .filter({ recipient_email: u.email }, "-created_date", 30)
        .catch(() => []);
      if (!stopped) setNotifCount(notifs.filter(n => !n.read).length);
    }
    function onNotificationsRead(event) {
      const count = Number(event.detail?.count || 1);
      setNotifCount(prev => Math.max(0, prev - count));
      if (userEmail) refreshNotifications();
    }
    window.addEventListener("stage:notifications-read", onNotificationsRead);
    refreshNotifications();
    return () => {
      stopped = true;
      window.removeEventListener("stage:notifications-read", onNotificationsRead);
    };
  }, []);

  useEffect(() => {
    const gestureTarget = (target) => (target instanceof Element ? target : null);

    const mostlyHorizontal = (deltaX, deltaY) => Math.abs(deltaX) > Math.abs(deltaY) * 1.25;

    // A card or shell that cannot scroll still sits under the finger and swallows
    // the gesture. The nearest real scroller (page column, banner, dialog) should move.
    const trappedScroller = (start) => {
      let blocked = false;
      let scroller = null;
      let node = start;
      while (node && node !== document.documentElement) {
        const overflowY = getComputedStyle(node).overflowY;
        const canScroll = (overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1;
        if (canScroll) {
          scroller = node;
          break;
        }
        if (overflowY === "hidden" || overflowY === "auto" || overflowY === "scroll") blocked = true;
        node = node.parentElement;
      }
      return blocked ? scroller : null;
    };

    const scrollBy = (scroller, deltaY) => {
      const before = scroller.scrollTop;
      const max = scroller.scrollHeight - scroller.clientHeight;
      scroller.scrollTop = Math.max(0, Math.min(max, before + deltaY));
      return scroller.scrollTop !== before;
    };

    const onWheel = (event) => {
      if (event.defaultPrevented || mostlyHorizontal(event.deltaX, event.deltaY)) return;
      const start = gestureTarget(event.target);
      if (!start) return;
      const scroller = trappedScroller(start);
      if (scroller && scrollBy(scroller, event.deltaY)) event.preventDefault();
    };

    let lastTouchY = null;
    const onTouchStart = (event) => {
      lastTouchY = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event) => {
      if (event.defaultPrevented || lastTouchY == null || !event.touches[0]) return;
      const y = event.touches[0].clientY;
      const deltaY = lastTouchY - y;
      lastTouchY = y;
      if (Math.abs(deltaY) < 0.5) return;
      const start = gestureTarget(event.target);
      if (!start) return;
      const scroller = trappedScroller(start);
      if (scroller && scrollBy(scroller, deltaY)) event.preventDefault();
    };
    const onTouchEnd = () => {
      lastTouchY = null;
    };

    document.addEventListener("wheel", onWheel, { passive: false, capture: true });
    document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    document.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    document.addEventListener("touchend", onTouchEnd, { capture: true });
    document.addEventListener("touchcancel", onTouchEnd, { capture: true });
    return () => {
      document.removeEventListener("wheel", onWheel, { capture: true });
      document.removeEventListener("touchstart", onTouchStart, { capture: true });
      document.removeEventListener("touchmove", onTouchMove, { capture: true });
      document.removeEventListener("touchend", onTouchEnd, { capture: true });
      document.removeEventListener("touchcancel", onTouchEnd, { capture: true });
    };
  }, []);

  return (
    <div
      className={cn(
        "flex flex-col h-screen overflow-hidden",
        isVideoTheme ? "bg-transparent" : "bg-background"
      )}
    >

      <ProfileCompletionModal
        open={showProfileModal}
        player={myPlayer}
        allowClubOnboarding={canPromptForClubOnboarding}
        onComplete={(club) => {
          setShowProfileModal(false);
            if (club) {
              setMyClubId(club.id);
              setMyClub(club);
              setMyPlayerClub(club);
              try { localStorage.setItem("stage_club_id", club.id); } catch { /* ignore */ }
            }
        }}
      />
      <ClubOnboardingModal
        open={showClubModal && !showProfileModal && canPromptForClubOnboarding}
        player={myPlayer}
        onComplete={(club) => {
          setShowClubModal(false);
            if (club) {
              setMyClubId(club.id);
              setMyClub(club);
              setMyPlayerClub(club);
              const nextIntent = myPlayer ? "both" : "president";
              setAccountIntent(nextIntent);
            try {
              localStorage.setItem("stage_club_id", club.id);
              writeAccountIntent(nextIntent, currentUserId);
            } catch { /* ignore */ }
          }
        }}
      />

      {isVideoTheme && (
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none live-dark-stage">
          <div className="live-dark-stage__media">
            <img
              key={isLiveDark ? liveDarkBgUrl : "default-live"}
              src={
                isLiveDark && liveDarkBgUrl
                  ? liveDarkBgUrl
                  : "https://media.base44.com/images/public/69c51f9745b037f35a61ba4a/fbcf1e4e7_1C12710F-CA04-4F58-908B-BCE68BB4500E.png"
              }
              alt=""
              className="live-dark-stage__img"
              decoding="async"
              style={
                isLiveDark
                  ? { filter: liveDarkFx.blur > 0 ? `blur(${liveDarkFx.blur}px)` : "none" }
                  : undefined
              }
            />
          </div>
          {isWhiteTheme ? (
            <>
              <div className="absolute inset-0 bg-white/60" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top,rgba(255,255,255,.95) 0%,rgba(255,255,255,.4) 40%,rgba(255,255,255,.2) 100%)",
                }}
              />
            </>
          ) : (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `rgba(6, 18, 42, ${isLiveDark ? liveDarkFx.overlay : 0.45})`,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(0,0,0,.72) 0%, rgba(0,0,0,.18) 45%, rgba(0,0,0,.12) 100%), radial-gradient(ellipse at center, transparent 40%, rgba(0,8,24,.35) 100%)",
                }}
              />
            </>
          )}
        </div>
      )}

      {/* ── MOBILE TOP BAR (phone only) ───────────────────────── */}
      {showAdminHeader ? (
        <AdminMobileTopBar pathname={location.pathname} theme={theme} setTheme={setTheme} />
      ) : (
        <MobileTopBar
          myPlayer={myPlayer}
          myClub={mobileClubIdentity}
          presidentClub={myClub}
          accountMode={effectiveAccountMode}
          theme={theme}
          setTheme={setTheme}
          pathname={location.pathname}
          isAdmin={isAdmin}
        />
      )}

      {/* ── EAFC26 HEADER (desktop only) ──────────────────────── */}
      <header
        className={cn("stage-themed-header relative z-50 shrink-0 overflow-visible hidden md:block", !showAdminHeader && "stage-arena-header", !showAdminHeader && isWhiteTheme && "stage-arena-header-light")}
        style={{
          background: isWhiteTheme
            ? "linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.74) 100%)"
            : "linear-gradient(180deg, #0b1024 0%, #080d1b 100%)",
          boxShadow: isWhiteTheme ? "0 4px 24px rgba(15,23,42,0.15)" : "0 4px 24px rgba(0,0,0,0.55)",
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: showAdminHeader ? "linear-gradient(90deg, transparent 0%, #00E5BD 15%, #00E5BD 85%, transparent 100%)" : "linear-gradient(90deg, transparent, #96d6ff, #ffffff, #96d6ff, transparent)", opacity: isWhiteTheme ? 0.45 : 0.65 }} />
        <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: showAdminHeader ? "linear-gradient(90deg, transparent 0%, #00E5BD 15%, #00E5BD 85%, transparent 100%)" : "linear-gradient(90deg, transparent, #96d6ff, #ffffff, #96d6ff, transparent)", opacity: isWhiteTheme ? 0.45 : 0.65 }} />

        <div className="flex min-h-[3.75rem] h-16 items-stretch">

          <Link to="/" className="flex shrink-0 items-center px-4 sm:px-5 self-stretch">
            <img src={LogoImg} alt="STAGE" className="h-12 w-auto object-contain sm:h-14" />
          </Link>

          <div className="flex min-w-0 flex-1 items-stretch overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

            {!showAdminHeader && (myPlayer || myPresidentClubId) && (
              <div className="flex shrink-0 items-center px-3 sm:px-4">
                <HeaderIdentityMenu
                  myPlayer={myPlayer}
                  myClub={myClub}
                  myClubId={myPresidentClubId}
                  accountMode={effectiveAccountMode}
                  subscriptionTier={subscriptionTier}
                  userCredits={authUser?.credits ?? authContextUser?.credits ?? null}
                  isWhiteTheme={isWhiteTheme}
                />
              </div>
            )}

            {showAdminHeader ? (
              <>
                <div className="hidden sm:flex shrink-0 items-center px-3">
                  <span style={{ ...headingFont, fontWeight: 600, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "#f87171" }}>
                    Stage Control Panel
                  </span>
                </div>
                <SidebarNavSectionDropdowns
                  variant="header"
                  groups={adminGroupsWithBadges}
                  pathname={location.pathname}
                  isWhiteTheme={isWhiteTheme}
                />
              </>
            ) : (
              <SidebarNavSectionDropdowns
                variant="header"
                groups={headerNavGroups}
                stableLabels
                arena
                pathname={location.pathname}
                isWhiteTheme={isWhiteTheme}
              />
            )}

            <div className="hidden sm:flex shrink-0 items-center gap-2 px-3 self-stretch">
              {/* <span style={{ ...headingFont, fontWeight: 500, fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase", color: isWhiteTheme ? "rgba(15,23,42,0.35)" : "rgba(0,229,189,0.22)" }}>
                STAGE v2.0
              </span> */}
              {!showAdminHeader && transferWindowIndicator ? (
                <span
                  className="stage-arena-transfer-status"
                  role="status"
                  aria-label={transferWindowIndicator}
                >
                  <span className="stage-arena-transfer-dot" aria-hidden="true" />
                  <span className="stage-arena-transfer-label">Transfer window</span>
                  <span className="stage-arena-transfer-open">Open</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 px-2 sm:px-3">
            {showAdminHeader && <Link to="/admin" aria-label="Admin home" className="rounded p-2 text-white/55 hover:text-white"><Home className="h-[1.125rem] w-[1.125rem]" /></Link>}
            <NotificationBell />
            {showAdminTakeoverChip && (
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem("admin_takeover_club_id");
                  localStorage.setItem("stage_admin_effective_role_id", "0");
                  navigate("/admin");
                }}
                className="flex shrink-0 items-center gap-1.5 rounded px-2 py-1.5 transition-colors hover:bg-amber-500/15 ml-0.5"
                style={{
                  ...headingFont,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "#fbbf24",
                  border: "1px solid rgba(245,158,11,0.45)",
                  background: "rgba(245,158,11,0.08)",
                }}
                title={
                  takeoverClubName
                    ? `Admin · viewing ${takeoverClubName} — click to return to Admin`
                    : "Admin takeover active — click to return to Admin panel"
                }
              >
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            <Link
              to="/settings"
              className="rounded p-2 transition-all"
              style={{ color: location.pathname === "/settings" ? TEAL : (isWhiteTheme ? "rgba(15,23,42,0.55)" : "rgba(255,255,255,0.35)"), background: location.pathname === "/settings" ? "rgba(0,229,189,0.1)" : "transparent" }}
            >
              <Settings className="h-4 w-4" />
            </Link>

            <div className="flex items-center gap-1 px-2 py-1 ml-1" style={{ background: isWhiteTheme ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.04)", border: "1px solid rgba(0,229,189,0.12)", borderRadius: 2 }}>
              <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: isWhiteTheme ? "rgba(15,23,42,0.55)" : "rgba(0,229,189,0.5)" }} />
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                aria-label="Website theme"
                className="stage-nav-theme cursor-pointer bg-transparent outline-none max-w-[5rem] sm:max-w-none"
                style={{ ...headingFont, fontWeight: 600, fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: isWhiteTheme ? "rgba(15,23,42,0.75)" : "rgba(255,255,255,0.55)" }}
              >
                {SELECTABLE_THEMES.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#080f1c] text-white normal-case">{t.label}</option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-1 px-2 py-1.5 transition-colors hover:bg-red-500/10 ml-0.5"
                style={{ ...headingFont, fontSize: 12, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "#f87171", borderRadius: 2 }}
                title="Admin"
              >
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
          </div>
        </div>

      </header>

      {/* ── BODY ─────────────────────────────────────────────── */}
      <div className={cn("relative flex flex-1 overflow-hidden", isVideoTheme && "z-[1]")}>
        <main
          className={cn(
            "relative z-[1] min-w-0 flex-1 overflow-x-clip",
            location.pathname === "/dashboard" && "dashboard-page-shell",
            isBannerStickyFullBleedRoute(location.pathname)
              || isScheduleFullBleedRoute(location.pathname)
              || isNewsFullBleedRoute(location.pathname)
              || isTournamentHubFullBleedRoute(location.pathname)
              ? "overflow-hidden"
              : "overflow-y-auto",
            isVideoTheme ? "bg-transparent" : "bg-background"
          )}
        >
          {/* Home is full-bleed (hero/footer); other pages keep max-width + bottom pad for mobile tabs */}
          {location.pathname === "/" ? (
            <div className="min-h-full pb-[calc(var(--mobile-tab-h)+var(--safe-bottom)+3.75rem)] md:pb-0">
              <Outlet />
            </div>
          ) : isNewsFullBleedRoute(location.pathname) ? (
            <div className="h-full min-h-0 overflow-hidden">
              <Outlet />
            </div>
          ) : isBannerStickyFullBleedRoute(location.pathname) || isScheduleFullBleedRoute(location.pathname) || isTournamentHubFullBleedRoute(location.pathname) ? (
            <div className="absolute inset-0 flex min-h-0 flex-col overflow-hidden pb-[calc(var(--mobile-tab-h)+var(--safe-bottom))] md:pb-0">
              <Outlet />
            </div>
          ) : fullBleedProfileRoute || location.pathname === "/dashboard" ? (
            <div className="min-h-full pb-[calc(var(--mobile-tab-h)+var(--safe-bottom)+3.75rem)] md:pb-8">
              <Outlet />
            </div>
          ) : (
            <div className="min-h-full pb-[calc(var(--mobile-tab-h)+var(--safe-bottom)+3.75rem)] md:pb-8">
              <div className="mx-auto w-full max-w-7xl">
                <Outlet />
              </div>
            </div>
          )}
        </main>
      </div>

      <MobileWalkthrough pathname={location.pathname} showTrigger={isTournamentLimited || showAdminHeader} />


      {/* ── MOBILE BOTTOM NAV ─────────────────────────────────── */}
      {showAdminHeader ? (
        <AdminMobileBottomBar pathname={location.pathname} />
      ) : (
        <MobileBottomBar
          pathname={location.pathname}
          myPlayer={myPlayer}
          myClub={mobileClubIdentity}
          accountMode={effectiveAccountMode}
          notifCount={notifCount}
          isTournamentLimited={isTournamentLimited}
          tournamentId={effectiveUser?.limited_tournament_id}
          participantType={tournamentParticipantType}
          transferWindowOpen={transferWindowOpen}
        />
      )}
    </div>
  );
}
