import { useDiscoveryText } from "@/hooks/useDiscoveryText";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, List, Search } from "lucide-react";
import { Link } from "react-router-dom";
import IdentityAvatar from "@/components/profile/IdentityAvatar";
import { useCardProgression } from "@/hooks/useCardProgression";
import "./directory.css";

export function DirectoryHeader({ kind, title, count, loading, scoped }) {
  const dt = useDiscoveryText();
  return <header className="directory-header">
    <div>
      <p className="directory-eyebrow">{dt("STAGE /")} {scoped ? dt("Tournament participants") : dt("Community directory")}</p>
      <h1>{dt(title)}<span aria-hidden="true">.</span></h1>
      <p className="directory-intro">{dt("Players. Clubs. Managers. The people and identities behind the game.")}</p>
    </div>
    <div className="directory-header-side">
      <div className="directory-total"><strong>{loading ? "—" : count}</strong><span>{kind === "players" ? dt(count === 1 ? "Player profile" : "Player profiles") : kind === "clubs" ? dt(count === 1 ? "Club profile" : "Club profiles") : dt(count === 1 ? "Manager profile" : "Manager profiles")}</span></div>
      {!scoped && <nav aria-label={dt("Community directories")}>
        <Link to="/directory?type=players" aria-current={kind === "players" ? "page" : undefined}>{dt("Players")}</Link>
        <Link to="/directory?type=clubs" aria-current={kind === "clubs" ? "page" : undefined}>{dt("Clubs")}</Link>
        <Link to="/directory?type=managers" aria-current={kind === "managers" ? "page" : undefined}>{dt("Managers")}</Link>
      </nav>}
    </div>
  </header>;
}

export function DirectoryTools({ children, search, onSearch, placeholder, view, onView, sort, onSort }) {
  const dt = useDiscoveryText();
  return <div className="directory-tools">
    <label className="directory-search"><Search size={18} aria-hidden="true" /><span className="sr-only">{placeholder}</span><input type="search" value={search} onChange={e => onSearch(e.target.value)} placeholder={placeholder} /></label>
    {children}
    <label className="directory-select"><span className="sr-only">{dt("Sort profiles")}</span><select value={sort} onChange={e => onSort(e.target.value)}><option value="asc">{dt("Name: A–Z")}</option><option value="desc">{dt("Name: Z–A")}</option></select></label>
    <div className="directory-view" role="group" aria-label={dt("Directory layout")}>
      <button type="button" aria-label={dt("Grid view")} aria-pressed={view === "grid"} onClick={() => onView("grid")}><LayoutGrid size={19} /></button>
      <button type="button" aria-label={dt("List view")} aria-pressed={view === "list"} onClick={() => onView("list")}><List size={20} /></button>
    </div>
  </div>;
}

function DirectoryPlayerLevel({ playerId }) {
  const dt = useDiscoveryText();
  const { card, error } = useCardProgression(playerId);
  const level = card?.level;
  return <span className="directory-player-level" aria-label={dt("STAGE Card Level {v0}", {v0: level ?? dt("unavailable")})} title={error ? dt("Card Level is temporarily unavailable") : dt("STAGE Card Level — earned through official match participation")}>
    <span>{dt("LV")}</span><strong>{level ?? "—"}</strong>
  </span>;
}

export function DirectoryCard({ kind, item, club, profileLabel }) {
  const dt = useDiscoveryText();
  const isClub = kind === "clubs";
  const isManager = kind === "managers";
  const name = isClub ? item.name : isManager ? item.display_name : item.gamertag;
  const image = isClub ? item.logo_url : item.avatar_url;
  const country = dt.country(item.country_code, item.country);
  return <Link to={`/${isClub ? "clubs" : "players"}/${isManager ? item.player_id : item.id}`} className="directory-card">
    <div className="directory-card-banner" aria-hidden="true">
      {item.banner_url && <div className="directory-card-art" style={{ backgroundImage: `url(${item.banner_url})`, backgroundSize: `${item.banner_zoom || 150}%`, backgroundPosition: item.banner_position || "50% 50%" }} />}
      <div className="directory-card-shade" />
      <span className="directory-card-index">{isClub ? (item.tag || dt("CLUB")) : isManager ? dt("MANAGER") : [item.position, item.secondary_position].filter(Boolean).join(" / ") || dt("PLAYER")}</span>
    </div>
    <div className="directory-card-body">
      <IdentityAvatar src={image} name={name} alt="" className="directory-avatar" position={isClub ? item.logo_position : item.avatar_position} zoom={isClub ? item.logo_zoom : item.avatar_zoom} />
      <div className="directory-card-identity"><div className="directory-card-name"><h2>{name || (isClub ? dt("Club") : dt("Player"))}</h2>{kind === "players" && <DirectoryPlayerLevel playerId={item.id} />}</div>
        <p className="directory-card-meta">{[item.platform, isClub ? dt(item.region) : country].filter(Boolean).join(" · ") || dt("STAGE community")}</p>
        {!isClub && <p className="directory-card-affiliation">{club?.name || (item.club_id ? dt("Club player") : dt("Free agent"))}</p>}
        {isClub && country && <p className="directory-card-affiliation">{country}</p>}
      </div>
      <span className="directory-card-link">{profileLabel}<ArrowRight size={18} aria-hidden="true" /></span>
    </div>
  </Link>;
}

export function DirectoryPagination({ page, totalPages, onPage }) {
  const dt = useDiscoveryText();
  if (totalPages <= 1) return null;
  return <nav className="directory-pagination" aria-label={dt("Directory pages")}>
    <button type="button" aria-label={dt("Previous page")} disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft size={18} /></button>
    <span>{dt("Page {page} of {pages}", {page, pages: totalPages})}</span>
    <button type="button" aria-label={dt("Next page")} disabled={page === totalPages} onClick={() => onPage(page + 1)}><ChevronRight size={18} /></button>
  </nav>;
}
