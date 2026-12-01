// Format presentation only; persisted names and competition calculations stay unchanged.
export function dashboardNumber(value, language = 'en', digits = 0) {
  return new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(Number(value) || 0);
}

export function dashboardDate(value, language, fallback = '—', options) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return fallback;
  if (options) return date.toLocaleDateString(language, options);
  return `${date.toLocaleDateString(language, { weekday: 'short', day: '2-digit', month: 'short' })} · ${date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit', hour12: false })}`;
}

export function dashboardDuration(days, t) {
  if (days == null) return '—';
  const unit = key => t(`commonPages.dashboard${key}Unit`);
  if (days < 1) return `<1${unit('Day')}`;
  if (days < 30) return `${days}${unit('Day')}`;
  const months = Math.floor(days / 30);
  if (days < 365) return `${months}${unit('Month')}`;
  const years = Math.floor(days / 365);
  const remaining = Math.floor((days % 365) / 30);
  return `${years}${unit('Year')}${remaining ? ` ${remaining}${unit('Month')}` : ''}`;
}

const SYSTEM_LABELS = {
  open: 'Open', registration: 'Registered', draft: 'Draft', completed: 'Completed', cancelled: 'Cancelled',
  live: 'Live', in_progress: 'InProgress', league_phase: 'InProgress',
  group: 'GroupStage', group_stage: 'GroupStage', knockout: 'Knockout', playoffs: 'Playoffs',
  league: 'League', tournament: 'Tournament', eliminated: 'Eliminated', final: 'Final',
  registered: 'Registered', 'in progress': 'InProgress', trial: 'Trial', academy: 'Academy',
  squad: 'SquadPlayer', 'squad player': 'SquadPlayer', squad_player: 'SquadPlayer',
  important: 'ImportantPlayer', 'important player': 'ImportantPlayer', important_player: 'ImportantPlayer',
  star: 'StarPlayer', 'star player': 'StarPlayer', star_player: 'StarPlayer',
  founder_player: 'FounderPlayer', 'founder player': 'FounderPlayer', manager: 'Manager', 'club manager': 'Manager', ownership: 'Manager', founder: 'FounderPlayer',
};

export function dashboardSystemLabel(value, t) {
  const key = SYSTEM_LABELS[String(value || '').toLowerCase()];
  return key ? t(`commonPages.dashboard${key}`) : value;
}

export function dashboardProgress(value, t) {
  const text = String(value || '');
  let match = /^Group (.+) · #(\d+)$/.exec(text);
  if (match) return t('commonPages.dashboardGroupPosition', { group: match[1], position: match[2] });
  match = /^Round (\d+(?:\/\d+)?)$/.exec(text);
  if (match) return t('commonPages.dashboardRound', { round: match[1] });
  match = /^(\d+) pts(?: · (\d+) played)?$/.exec(text);
  if (match) return t(`commonPages.dashboardProgress${match[2] ? 'Played' : 'Points'}`, { points: match[1], played: match[2] });
  return dashboardSystemLabel(value, t);
}

export function dashboardRegion(value, t) {
  const regions = { europe: 'Europe', 'north america': 'NorthAmerica', 'south america': 'SouthAmerica', africa: 'Africa', asia: 'Asia', oceania: 'Oceania', global: 'Global' };
  const key = regions[String(value || '').toLowerCase().replaceAll('_', ' ').replaceAll('-', ' ')];
  return key ? t(`commonPages.dashboardRegion${key}`) : value;
}
