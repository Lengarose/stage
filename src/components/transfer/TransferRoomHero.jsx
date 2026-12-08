import { useDiscoveryText } from "@/hooks/useDiscoveryText";
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { formatWindowDeadline, viewerTimeZone } from '@/lib/transferWindowDeadline';
import { Link } from 'react-router-dom';
import gamers from '@/assets/landing/gamers.webp';
import dribble from '@/assets/landing/dribble.webp';
import penalty from '@/assets/landing/penalty.webp';
import team from '@/assets/landing/team.webp';
import moments1 from '@/assets/landing/moments-1.webp';
import moments2 from '@/assets/landing/moments-2.webp';

const defaults = [gamers,dribble,penalty,team,moments1,moments2].map(url=>({url,position:'50% 30%',zoom:100}));
export default function TransferRoomHero({ presentation, freeCount, expiringCount, canManage, clubName, windowOpen, currentWindow, artworkStatus = "ready", onRetryArtwork }) {
  const dt = useDiscoveryText();
  const slides=artworkStatus === "ready" ? (presentation.banner_slides.length ? presentation.banner_slides : defaults) : [];
  const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[focused,setFocused]=useState(false);
  const reduce=useReducedMotion(),active=slides.length ? index % slides.length : 0;
  useEffect(()=>{
    if(reduce||paused||focused||slides.length<2)return;
    const timer=setInterval(()=>setIndex(n=>(n+1)%slides.length),presentation.banner_interval_seconds*1000);
    return ()=>clearInterval(timer);
  },[reduce,paused,focused,slides.length,presentation.banner_interval_seconds]);
  function step(direction){if(!slides.length)return;setIndex((active+direction+slides.length)%slides.length);}
  return <section className="transfer-room-hero" aria-label={dt("Transfer Room introduction")} onFocus={()=>setFocused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
    <div className="tr-hero-images" aria-hidden="true">{slides.map((s,i)=><div key={`${s.url}:${i}`} className={`tr-hero-image ${i===active?'is-active':''}`}><img src={s.url} alt="" loading={i===0?'eager':'lazy'} style={{objectPosition:s.position,transform:`scale(${s.zoom/100})`,transformOrigin:s.position}}/></div>)}</div>
    <div className="tr-hero-shade"/>
    <div className="tr-hero-top"><div className="tr-kicker">{dt("STAGE / THE TRANSFER MARKET")}</div><div className="tr-window-summary"><span className="tr-window-state"><i/>{windowOpen?dt("Transfer window open"):dt("Explore the market")}</span>{windowOpen&&currentWindow?.end_date&&<span className="tr-window-local-close">{dt("Closes")} {formatWindowDeadline(currentWindow.end_date, viewerTimeZone(), dt.language)}<small>{dt("Your time ·")} {viewerTimeZone()}</small></span>}</div></div>
    <div className="tr-hero-copy"><h1>{dt(presentation.hero_title)}</h1><p>{dt(presentation.hero_description)}</p>
      <div className="tr-hero-actions"><a href="#transfer-talent" className="tr-primary">{dt("Explore players")} <ArrowDownRight size={19}/></a><Link to="/profile" className="tr-text-link">{dt("Your player profile")} <ArrowUpRight size={17}/></Link></div>
      <div className="tr-hero-numbers"><div><strong>{freeCount}</strong><span>{dt("Free agents")}</span></div><div><strong>{expiringCount}</strong><span>{dt("Expiring contracts")}</span></div><div className="tr-desk"><span>{canManage?dt("Your recruitment desk"):dt("Your next chapter")}</span><b>{canManage?clubName:dt("Get discovered. Make your move.")}</b></div></div>
    </div>
    {artworkStatus !== "ready" && <div className="tr-artwork-status" role="status">{artworkStatus === "loading" ? dt("Loading slideshow…") : <>{dt("Slideshow could not be loaded.")} <button type="button" onClick={onRetryArtwork}>{dt("Retry")}</button></>}</div>}
    {slides.length > 0 && <div className="tr-hero-bottom"><span className="tr-photo-count">{String(active+1).padStart(2,'0')} <small>/ {String(slides.length).padStart(2,'0')}</small></span><div className="tr-photo-dots" aria-label={dt("Banner photos")}>{slides.map((s,i)=><button key={`${s.url}:${i}`} type="button" aria-label={dt("Show banner photo {v0}", {v0: i+1})} aria-pressed={active===i} className={active===i?'is-active':''} onClick={()=>setIndex(i)}/>)}</div><div className="tr-photo-controls"><button type="button" aria-label={dt("Previous banner photo")} onClick={()=>step(-1)}><ChevronLeft size={20}/></button><button type="button" aria-label={paused?dt("Play banner slideshow"):dt("Pause banner slideshow")} aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button><button type="button" aria-label={dt("Next banner photo")} onClick={()=>step(1)}><ChevronRight size={20}/></button></div></div>}
  </section>;
}
