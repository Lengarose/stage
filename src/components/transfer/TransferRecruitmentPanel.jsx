import { useDiscoveryText } from "@/hooks/useDiscoveryText";
import { ArrowUpRight, FileText, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import IdentityAvatar from '@/components/profile/IdentityAvatar';
export default function TransferRecruitmentPanel({entry,canManage,canOffer,getOfferBlockReason,onOffer,officialRecruitment,windowOpen}){
  const dt = useDiscoveryText();
  if(!entry)return <div className="tr-detail"><p className="tr-detail-kicker">{dt("Player dossier")}</p><UserRound size={35}/><h3 className="mt-5">{dt("Your next signing")}</h3><p className="tr-detail-meta">{dt("Select a player to explore their profile and recruitment options.")}</p></div>;
  const {player,contract,badgeType,days_left}=entry,blocked=getOfferBlockReason(player,contract),allowed=canOffer(player,contract);
  return <div className="tr-detail"><p className="tr-detail-kicker">{dt("Player dossier /")} {player.position || dt("Talent")}</p><IdentityAvatar src={player.avatar_url} name={player.gamertag} position={player.avatar_position} zoom={player.avatar_zoom} className="tr-detail-avatar"/><h3>{player.gamertag}</h3><p className="tr-detail-meta">{[player.position,player.secondary_position].filter(Boolean).join(' / ')}<br/>{dt.country(player.country_code,player.country) || dt("Global")} · {player.platform || dt("Platform not set")}</p>
    <div className="tr-detail-stats">{[['Matches',player.matches_played],['Goals',player.goals],['Assists',player.assists]].map(([label,value])=><div key={label}><b>{value ?? 0}</b><span>{dt(label)}</span></div>)}</div>
    <div className="tr-detail-terms"><span>{dt("Status")}</span><strong>{badgeType==='free_agent'?dt("Free agent"):days_left!=null?dt("Contract ends in {v0} days", {v0: days_left}):dt("Expiring contract")}</strong></div><p className="tr-detail-note">{dt("No transfer fee. Expiring players remain at their current club until their agreement ends; a future agreement starts afterward.")}</p>
    {contract?.current_club_name&&<div className="tr-detail-terms"><span>{dt("Current club")}</span><strong>{contract.current_club_name}</strong></div>}
    {player.bio&&<p className="tr-detail-note">{player.bio}</p>}
    <p className="tr-detail-note">{!canManage?dt("Club Managers can make offers. Everyone can explore players and view their profiles."):blocked==='signed'?dt("Your club already has an active contract with this player."):blocked?dt("You already have a live offer for this player."):badgeType!=='free_agent'?dt("Offer a future agreement. The current contract stays in force until expiry, and official eligibility is checked again before activation."):officialRecruitment?dt("Official transfer and free-player eligibility rules apply. Final terms are agreed in the contract offer."):windowOpen?dt("Explore their profile, then make an offer on behalf of your club."):dt("Transfer-window rules apply. Review the current window before sending an offer.")}</p>
    {canManage&&<button type="button" className="tr-primary" disabled={!allowed} onClick={()=>onOffer(entry)}><FileText size={16}/>{blocked?dt("Offer unavailable"):badgeType==='free_agent'?dt("Make an offer"):dt("Offer future agreement")}<ArrowUpRight size={17}/></button>}
    <Link className="tr-profile-link" to={`/players/${player.id}`}>{dt("View full player profile")} <ArrowUpRight size={16}/></Link>
  </div>;
}
