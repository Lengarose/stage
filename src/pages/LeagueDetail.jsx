import { useCompetitionText } from '@/hooks/useCompetitionText';
import '@/components/competition/competitionPages.css';
import '@/components/competition/regionalDarkRed.css';
import IdentityAvatar from "@/components/profile/IdentityAvatar";
import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { stageClient, resolveMyPlayerAndClub } from '@/api/stageClient';
import { sortStandings } from '@/lib/competitionUtils';
import { gostAccess } from '@/lib/gostOverview';
import { STAGE_QUALIFICATION_RULES, REGIONS } from '@/lib/qualificationConfig';
import { selectRegionalEdition, historicalRegional, regionalTabs, orderRegionalStandings } from '@/lib/regionalPresentation';
import { editionProgress } from '@/lib/gostDetail';
import { penaltyOutcome } from '@/lib/penaltyOutcome';
import { GostTrophy } from '@/pages/Competitions';
import CompetitionTextTabs from '@/components/competition/CompetitionTextTabs';
import ParticipantDirectory from '@/components/competition/ParticipantDirectory';
import RegionalCycleDraw from '@/components/competition/RegionalCycleDraw';
import EditionParticipationConditions from '@/components/competition/EditionParticipationConditions';
import LeagueCompetitionStages from '@/components/LeagueCompetitionStages';
import TournamentLeaderboard from '@/components/TournamentLeaderboard';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { competitionPagePresentation } from '@/lib/competitionPagePresentation';

const action = 'inline-flex min-h-11 items-center gap-2 py-2 font-semibold focus-visible:ring-2 focus-visible:ring-primary';
const heading = 'font-heading text-2xl uppercase sm:text-3xl';
const label = value => String(value || 'Draft').replaceAll('_', ' ');

function RegionalTable({ edition, standings }) {
  const ct = useCompetitionText();

  const rows = orderRegionalStandings(edition, sortStandings(standings));
  const rules = Array.isArray(edition.qualification_rules) ? edition.qualification_rules : STAGE_QUALIFICATION_RULES;
  return !rows.length ? <p className="py-10 text-muted-foreground">{ct("No standings recorded yet.")}</p> : <div className="max-w-full overflow-x-auto border-y border-border"><table className="w-full min-w-[700px] text-sm"><thead><tr className="border-b border-border text-xs text-muted-foreground">{['#','Club','P','W','D','L','GF','GA','GD','PTS','Route'].map(c => <th key={c} className={`px-3 py-3 ${c === 'Club' ? 'text-left' : 'text-center'}`}>{ct(c)}</th>)}</tr></thead><tbody>{rows.map((row,i) => {
    const excluded = row.is_excluded || edition.withdrawn_club_ids?.includes(row.club_id);
    const position = i+1;
    const zone = (gostAccess.qualifications_open || historicalRegional(edition)) && Number(edition.division) === 1 ? rules.find(r => r.positions?.includes(position)) : null;
    const promoted = Number(edition.division) > 1 && (edition.regional_structure_version ? row.is_promoted || position===1 : edition.promoted_slots != null ? position <= edition.promoted_slots : row.is_promoted);
    const playoff = edition.regional_structure_version && Number(edition.division)===2 && !row.is_promoted && position>=2 && position<=5;
    const relegated = row.is_relegated || edition.relegated_slots != null && position > rows.length - edition.relegated_slots;
    return <tr key={row.id || row.club_id} className="border-b border-border"><td className="px-3 py-3 text-center">{excluded ? '—' : position}</td><td className="px-3 py-3"><Link to={`/clubs/${encodeURIComponent(row.club_id)}`} className="flex min-h-10 items-center gap-3 font-semibold">{row.club_logo_url && <IdentityAvatar src={row.club_logo_url} alt="" className="h-7 w-7 object-contain" />}{row.club_name || ct('Club unavailable')}</Link></td>{[row.played,row.wins,row.draws,row.losses,row.goals_for,row.goals_against,row.goal_difference,row.points].map((v,j)=><td key={j} className={`px-3 py-3 text-center tabular-nums ${j===7?'font-bold text-foreground':'text-muted-foreground'}`}>{v ?? 0}</td>)}<td className="px-3 py-3 text-xs text-muted-foreground">{excluded ? ct('Withdrawn — ineligible') : zone?.competitionName || (promoted ? ct('Promotion') : playoff ? ct('Promotion play-off') : relegated ? ct('Relegation') : '—')}</td></tr>;
  })}</tbody></table></div>;
}

function Movement({ edition, editions }) {
  const ct = useCompetitionText();

  if (Number(edition.division) === 1) {
    if (!gostAccess.qualifications_open && !historicalRegional(edition)) return <section className="border-y border-border py-7"><h2 className={heading}>{ct("The road to GOST")}</h2><p className="mt-3 text-sm text-muted-foreground">{ct(gostAccess.closed_message)}</p></section>;
    const rules = Array.isArray(edition.qualification_rules) ? edition.qualification_rules : STAGE_QUALIFICATION_RULES;
    return <section className="border-y border-border py-7"><h2 className={heading}>{ct("The road to GOST")}</h2><p className="mt-3 text-sm text-muted-foreground">{ct("Qualification is confirmed from final Division 1 standings.")}</p><div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">{rules.map((rule,i) => <div key={rule.competitionSlug || i}><p className="font-semibold">{rule.competitionName || rule.competitionSlug}</p><p className="mt-1 text-sm text-muted-foreground">{ct("Positions")} {rule.positions?.[0]}–{rule.positions?.at(-1)}</p></div>)}</div></section>;
  }
  const hasUpper = editions.some(e => e.system_key === edition.system_key && Number(e.division) === Number(edition.division)-1);
  const hasLower = editions.some(e => e.system_key === edition.system_key && Number(e.division) === Number(edition.division)+1);
  return <section className="border-y border-border py-7"><h2 className={heading}>{ct("Promotion and relegation")}</h2><p className="mt-3 text-sm text-muted-foreground">{hasUpper ? ct("Promotion to Division {v0}{v1}", {v0: Number(edition.division)-1, v1: edition.promoted_slots != null ? ct(": top {places} positions.", {places: edition.promoted_slots}) : ct("; places awaiting edition configuration.")}) : ct('No linked upper division is configured.')} {hasLower ? ct("Relegation to the linked lower division{v0}", {v0: edition.relegated_slots != null ? ct(": bottom {places} positions.", {places: edition.relegated_slots}) : ct("; places awaiting edition configuration.")}) : ''} {ct("Final confirmed standings determine placement. This division does not qualify directly for GOST.")}</p></section>;
}

function LeagueEdition({ edition, editions, identity, tab, setTab, selectSeason, initialFixture }) {
  const ct = useCompetitionText();
  const money = value => `${ct.number(value, { maximumFractionDigits: 2 })} STC`;
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    let active = true, sequence = 0;
    async function load() {
      const request = ++sequence;
      try {
        const [directory, view] = await Promise.all([stageClient.http.get(`/regional-public/${encodeURIComponent(edition.id)}/clubs`),stageClient.http.get(`/competition-views/regional_league/${encodeURIComponent(edition.id)}`)]);
        if (!Array.isArray(directory.participants) || !Array.isArray(view.matches) || !Array.isArray(view.standings)) throw new Error('Incomplete edition response');
        if (active && request === sequence) { setData({...view,participants:directory.participants});setError(''); }
      } catch(e) { if(active && request === sequence)setError(e.message); }
    }
    void load();window.addEventListener('focus',load);
    return () => { active=false;window.removeEventListener('focus',load); };
  },[edition.id,revision]);
  if(error)return <div role="alert" className="py-10 text-destructive">{ct("Season data could not be loaded:")} {ct(error)}<button type="button" className={action} onClick={()=>setRevision(n=>n+1)}>{ct("Retry")}</button></div>;
  if(!data)return <p role="status" className="py-12">{ct("Loading edition...")}</p>;
  const {participants,matches,standings}=data;
  const progress=editionProgress(edition,participants,matches);
  const rows=orderRegionalStandings(edition,sortStandings(standings));
  const myClub=[identity?.club,identity?.presidentClub].find(c=>c&&participants.some(p=>p.id===c.id)) || identity?.club || identity?.presidentClub;
  const own=participants.some(c=>c.id === myClub?.id);
  const ownRow=own?rows.find(r=>r.club_id === myClub.id):null;
  const next=own?progress.upcoming.find(m=>[m.home_club_id,m.away_club_id].includes(myClub.id)):null;
  const leader=progress.played.length && rows.some(r=>Number(r.played)>0) ? rows.find(row=>!row.is_excluded && !edition.withdrawn_club_ids?.includes(row.club_id)) : null;
  const openFixture = match => setTab('stages',match.fixture_id || match.id);
  const previews = (list, empty) => list.length ? list.slice(0,3).map(m => <div key={m.id} className="border-b border-border py-3 text-sm"><p>{m.home_club_name} <strong>{progress.played.some(p=>p.id===m.id) ? `${m.home_score} – ${m.away_score}` : 'vs'}</strong> {m.away_club_name}</p>{m.scheduled_date && <p className="mt-1 text-muted-foreground">{ct.date(m.scheduled_date)}</p>}{penaltyOutcome(m,null,ct.language) && <p>{penaltyOutcome(m,null,ct.language)}</p>}{m.match_id ? <Link className={action} to={`/game-day?match=${encodeURIComponent(m.match_id)}`}>{ct("Open GAMEDAY")} <ArrowRight size={16}/></Link> : <button type="button" className={action} onClick={()=>openFixture(m)}>{ct("View matchday")} {m.round} <ArrowRight size={16}/></button>}</div>) : <p className="mt-3 text-sm text-muted-foreground">{ct(empty)}</p>;
  return <>
    {tab === 'overview' && <>
      <div className="grid gap-7 border-b border-border py-7 lg:grid-cols-[1.2fr_1fr]"><section><h2 className={heading}>{progress.finished ? edition.status==='archived'?ct('Archived season'):ct('Season completed') : edition.status==='in_progress' || progress.played.length ? ct('The season is underway') : participants.length ? matches.length?ct('Fixtures ready'):ct('Preparing the season') : ct('The season starts here')}</h2><p className="mt-3 text-sm text-muted-foreground">{progress.finished ? ct("Champion: {v0}", {v0: edition.winner_club_name || 'Not recorded'}) : leader ? ct("League leader: {v0}", {v0: leader.club_name}) : participants.length ? ct('Confirmed clubs are preparing for their scheduled matchdays.') : ct('Clubs are being confirmed. Fixtures and standings will follow the supported season workflow.')}</p><dl className="mt-5 flex flex-wrap gap-8"><div><dt className="text-sm text-muted-foreground">{ct("Confirmed clubs")}</dt><dd className="mt-1 text-2xl font-bold">{participants.length} / {edition.max_clubs}</dd></div><div><dt className="text-sm text-muted-foreground">{ct("Season status")}</dt><dd className="mt-1 font-bold capitalize">{ct(label(edition.status))}</dd></div>{progress.required.length>0&&<div><dt className="text-sm text-muted-foreground">{ct("Confirmed matches")}</dt><dd className="mt-1 font-bold">{progress.played.length} / {progress.required.length}</dd></div>}</dl>{progress.finished&&<button type="button" className={action} onClick={()=>setTab('table')}>{ct("Final standings")} <ArrowRight size={16}/></button>}</section><section className="lg:border-l lg:border-border lg:pl-8"><h2 className={heading}>{ct("Your club")}</h2><p className="mt-3 text-sm text-muted-foreground">{identity === undefined ? ct("Loading your club...") : own ? `${myClub.name} ${ct(ownRow?.is_excluded ? 'withdrew and is ineligible for honours and promotion in this edition' : 'participates in this edition')}.${!ownRow?.is_excluded && Number(ownRow?.played)>0 ? ' '+ct('Position {position}.', {position: rows.indexOf(ownRow)+1}) : ''}` : myClub ? ct("{v0} is not a confirmed participant in this edition.", {v0: myClub.name}) : ct('You do not have a participating club in this edition.')}</p>{next&&<div className="mt-3">{previews([next],'')}</div>}<button type="button" className={action} onClick={()=>setTab('clubs')}>{ct("View participating clubs")} <ArrowRight size={16}/></button></section></div>
      <div className="grid gap-8 py-7 lg:grid-cols-2"><section><h2 className={heading}>{ct("Next fixtures")}</h2>{previews(progress.upcoming,matches.length?'No accepted schedules yet.':'Fixtures have not been generated yet.')}<button type="button" className={action} onClick={()=>setTab('stages')}>{ct("Explore stages")} <ArrowRight size={16}/></button></section><section className="lg:border-l lg:border-border lg:pl-8"><h2 className={heading}>{ct("Recent results")}</h2>{previews([...progress.played].reverse(),'No confirmed results yet.')}<button type="button" className={action} onClick={()=>setTab('stages')}>{ct("View results")} <ArrowRight size={16}/></button></section></div>
      <Movement edition={edition} editions={editions}/><div className="grid gap-8 py-7 sm:grid-cols-2"><section><h2 className={heading}>{ct("Season rewards")}</h2><p className="mt-3 text-sm text-muted-foreground">{ct("Position-based STC prizes for eligible clubs.")}</p><button type="button" className={action} onClick={()=>setTab('rewards')}>{ct("View all rewards")} <ArrowRight size={16}/></button></section><section><h2 className={heading}>{ct("Past champions")}</h2><button type="button" className={action} onClick={()=>setTab('history')}>{ct("View history")} <ArrowRight size={16}/></button></section></div>
    </>}
    {tab==='clubs'&&<ParticipantDirectory participants={participants} myId={myClub?.id}/>}
    {tab==='table'&&<RegionalTable edition={edition} standings={standings}/>}
    {tab==='stages'&&<LeagueCompetitionStages key={`${edition.id}:${initialFixture || ''}`} initialFixtureId={initialFixture} naturalScroll kind="regional_league" editionId={edition.id} myClub={myClub} myEmail={identity?.user?.email} myGamertag={identity?.player?.gamertag} renderStandings={()=> <RegionalTable edition={edition} standings={standings}/>}/>}
    {tab==='stats'&&<TournamentLeaderboard naturalScroll tournamentId={edition.id} title={ct("Season Statistics")} statisticsUrl={`/competition-views/regional_league/${encodeURIComponent(edition.id)}/statistics`}/>}
    {tab==='rewards'&&<section><h2 className={heading}>{ct("Season rewards")}</h2>{edition.rewards?.rows?.length ? <><p className="my-4 text-sm text-muted-foreground">{edition.rewards.origin}{ct(". Eligibility and payment are determined by the established settlement workflow. Viewing this schedule does not establish that a payment was made.")}</p><div className="max-w-xl"><div className="flex justify-between border-b border-border py-3 text-xs uppercase text-muted-foreground"><span>{ct("Finishing position")}</span><span>{ct("STC prize")}</span></div>{edition.rewards.rows.map(row=><div key={row.position} className="flex justify-between border-b border-border py-3 text-sm"><span>{ct.label(row.position_label) || ct("Position {v0}", {v0: row.position})}</span><strong>{money(row.stc_amount)}</strong></div>)}</div></> : <p className="my-5 text-muted-foreground">{ct("No reliable reward configuration is available for this edition.")}</p>}<p className="mt-5">{ct("Champion’s trophy:")} {edition.trophy?.name || ct('Unavailable')}</p><p className="mt-3 text-sm text-muted-foreground">{ct("Recorded settlement state:")} {ct(edition.rewards?.payment_state || 'Not verified')}</p></section>}
    {tab==='history'&&<section><h2 className={heading}>{ct("Season history")}</h2>{editions.filter(e=>e.division_key===edition.division_key&&historicalRegional(e)).sort((a,b)=>Number(b.reset_series||0)-Number(a.reset_series||0)||b.season_number-a.season_number).map(e=><button type="button" key={e.id} onClick={()=>selectSeason(e.id,true)} className="flex min-h-20 w-full flex-wrap items-center justify-between gap-4 border-b border-border py-4 text-left"><span><strong>{ct("Group")} {e.group_code || 'A'} · {ct.label(e.season_label) || ct("Season {v0}", {v0: e.season_number})} </strong><p className="mt-1 text-sm text-muted-foreground capitalize">{ct(e.status)}{e.completed_at ? ` · ${ct.date(e.completed_at)}` : ''}</p></span><span className="text-sm">{ct("Champion:")} {e.winner_club_name || ct('Not recorded')}{e.trophy?.name ? ` · ${e.trophy.name}` : ''}</span><ArrowRight size={17}/></button>)}{!editions.some(e=>e.division_key===edition.division_key&&historicalRegional(e))&&<p className="py-8 text-muted-foreground">{ct("No completed or archived editions yet.")}</p>}</section>}
  </>;
}

function RegionalLeaguePage({slug}) {
  const ct = useCompetitionText();

  const [params,setParams]=useSearchParams();
  const [presentation,setPresentation]=useState(() => competitionPagePresentation('regional'));
  useEffect(() => {
    let active = true, sequence = 0;
    async function loadPresentation() {
      const request = ++sequence;
      try {
        const rows = await stageClient.entities.CompetitionPageConfig.filter({key:'regional'}, '-updated_date', 1);
        if (active && request === sequence) setPresentation(competitionPagePresentation('regional', rows[0] || {}));
      } catch { /* Keep the plain hero when custom artwork is unavailable. */ }
    }
    void loadPresentation();
    window.addEventListener('focus', loadPresentation);
    return () => { active = false; window.removeEventListener('focus', loadPresentation); };
  }, []);
  const [data,setData]=useState(null),[error,setError]=useState(''),[revision,setRevision]=useState(0),[identity,setIdentity]=useState(undefined);
  useEffect(()=>{let active=true;stageClient.http.get('/regional-public/overview').then(value=>{if(active){setData(value);setError('');}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[revision]);
  useEffect(()=>{let active=true;resolveMyPlayerAndClub().then(value=>{if(active)setIdentity(value);}).catch(()=>{if(active)setIdentity(null);});return()=>{active=false;};},[]);
  const edition=data?selectRegionalEdition(data.editions,slug,params.get('season')):null;
  const tab=regionalTabs.some(t=>t.value===params.get('tab'))?params.get('tab'):'overview';
  const setTab=(value,fixture)=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('tab',value);if(fixture)next.set('fixture',fixture);else next.delete('fixture');return next;});
  const selectSeason=(id,overview=false)=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('season',id);next.delete('fixture');if(overview)next.set('tab','overview');return next;});
  const rulesOpen=params.get('rules')==='1';
  const region=REGIONS.find(r=>r.slug===edition?.region_slug)?.name || edition?.region_slug || edition?.region;
  const heroImage = Number(edition?.division) === 1 ? presentation.region_headers[edition.region_slug] : null;
  return <main className="official-competition-ui competition-surface min-h-screen bg-background px-5 py-7 text-foreground sm:px-8"><div className="mx-auto max-w-7xl"><Link to="/leagues" className={action}><ArrowLeft size={17}/>{ct("Back to regional leagues")}</Link>
    {error?<div role="alert" className="py-12 text-destructive">{ct(error)}<button type="button" onClick={()=>setRevision(n=>n+1)} className={action}>{ct("Retry")}</button></div>:!data?<p role="status" className="py-16">{ct("Loading regional league...")}</p>:!edition?<p className="py-12">{ct("This edition is unavailable or its identity is ambiguous. Open a specific edition from Regional Leagues; unresolved duplicates need Admin identity review.")}</p>:<>
      <header className={`regional-league-detail-hero ${heroImage?.url ? 'has-region-image' : ''} relative grid grid-cols-[90px_minmax(0,1fr)] items-center gap-6 border-b border-border py-6 sm:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)_240px]`}>{heroImage?.url && <div className="regional-league-detail-photo" aria-hidden="true"><img src={heroImage.url} alt="" style={{objectPosition:heroImage.position, transform:`scale(${heroImage.zoom / 100})`}}/><div className="regional-league-detail-photo-fade"/></div>}<div className="gost-detail-trophy relative"><GostTrophy compact trophy={edition.trophy} guidance="Trophy not assigned."/></div><div className="relative min-w-0"><p className="text-sm uppercase text-muted-foreground">{ct(region)} {ct("· Division")} {edition.division} {ct("· Group")} {edition.group_code || 'A'}</p><h1 className="mt-3 break-words font-heading text-3xl uppercase sm:text-4xl">{edition.name}</h1><p className="mt-3 text-sm text-muted-foreground">{ct.label(edition.season_label) || ct("Season {v0}", {v0: edition.season_number})} · {edition.max_clubs} {ct("club capacity")}</p></div><div className="relative col-span-2 max-w-full space-y-3 sm:col-span-1 sm:col-start-2 lg:col-start-auto"><select aria-label={ct("League season")} value={edition.id} onChange={e=>selectSeason(e.target.value)} className="min-h-11 w-full max-w-full border border-border bg-background px-3 text-sm">{data.editions.filter(e=>e.division_key===edition.division_key).sort((a,b)=>Number(b.reset_series||0)-Number(a.reset_series||0)||b.season_number-a.season_number).map(e=><option key={e.id} value={e.id}>{ct("Group")} {e.group_code || 'A'} · {ct.label(e.season_label) || ct("Season {v0}", {v0: e.season_number})} · {ct(label(e.status))}{e.identity_conflict ? ct(' · Under review') : ''}</option>)}</select><p className="text-sm capitalize">{ct(label(edition.status))}</p>{!historicalRegional(edition) && <Link to={`/register-league?region=${encodeURIComponent(edition.region_slug)}`} className={action}>{ct("Your club’s participation")} <ArrowRight size={16}/></Link>}<button type="button" className={action} onClick={()=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('rules','1');return next;})}>{ct("View league rules")} <ArrowRight size={16}/></button></div></header>
      <CompetitionTextTabs items={regionalTabs} value={tab} onChange={setTab}/>
      {tab==='stages' && edition.regional_cycle_id && <RegionalCycleDraw key={edition.regional_cycle_id} cycleId={edition.regional_cycle_id}/>}
      {(edition.identity_conflict||edition.identity_unverified)&&<p role="status" className="my-4 break-all text-sm text-warning">{ct("Season information is being reviewed. Historical records have not been merged.")}</p>}
      <LeagueEdition key={edition.id} edition={edition} editions={data.editions} identity={identity} tab={tab} setTab={setTab} selectSeason={selectSeason} initialFixture={params.get('fixture')}/>
      <Dialog open={rulesOpen} onOpenChange={open=>{if(!open)setParams(previous=>{const next=new URLSearchParams(previous);next.delete('rules');return next;});}}><DialogContent className="max-h-[85dvh] overflow-y-auto rounded-none"><DialogTitle>{edition.name} {ct("rules")}</DialogTitle><DialogDescription>{ct("Division")} {edition.division} · {ct.label(edition.season_label) || ct("Season {v0}", {v0: edition.season_number})}</DialogDescription>{(edition.participation_conditions?.state!=='published' || edition.rules!==edition.participation_conditions.rules_text) && <p className="whitespace-pre-wrap text-sm">{edition.rules || ct('No additional league rules have been published for this edition.')}</p>}<EditionParticipationConditions conditions={edition.participation_conditions}/><Movement edition={edition} editions={data.editions}/>{edition.rules_file_url&&<a href={edition.rules_file_url} target="_blank" rel="noreferrer" className={action}>{ct("Open league rules file")}</a>}</DialogContent></Dialog>
    </>}
  </div></main>;
}
export default function LeagueDetail(){const {slug}=useParams();return <RegionalLeaguePage key={slug} slug={slug}/>;}
