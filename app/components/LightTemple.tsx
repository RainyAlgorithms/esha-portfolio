"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePortfolioData } from "../hooks/usePortfolioData";

type HackathonRow = { id: number; title: string; summary: string; award: string | null; full_description: string | null; tech_stack: string[]; repo_url: string | null; demo_url: string | null; };

type Hero = "fireboy" | "watergirl";
type Position = { x: number; y: number; vy: number; grounded: boolean };
type Party = Record<Hero, Position>;
const STONES = [
  { x: 0, y: 506, w: 265, h: 54 },
  { x: 337, y: 506, w: 190, h: 54 },
  { x: 597, y: 506, w: 403, h: 54 },
  { x: 75, y: 379, w: 202, h: 25 },
  { x: 344, y: 313, w: 196, h: 25 },
  { x: 638, y: 384, w: 225, h: 25 },
  { x: 735, y: 225, w: 197, h: 24 },
  { x: 112, y: 232, w: 168, h: 24 },
];
const SPAWN: Party = {
  fireboy: { x: 113, y: 486, vy: 0, grounded: true },
  watergirl: { x: 175, y: 486, vy: 0, grounded: true },
};
const spawn = (): Party => ({ fireboy: { ...SPAWN.fireboy }, watergirl: { ...SPAWN.watergirl } });
const FEET = 20, HEAD = 69, WIDTH = 11;
const SPEED = 3.55, GRAVITY = .6, JUMP = -13.3;

function stepPlayer(p: Position, dx: number, jump: boolean, hero: Hero): Position {
  let { x, y, vy, grounded } = p;
  if (jump && grounded) { vy = JUMP; grounded = false; }
  let nextX = Math.max(27, Math.min(973, x + dx * SPEED));
  for (const s of STONES) {
    if (y + FEET <= s.y + 2 || y - HEAD >= s.y + s.h - 2) continue;
    if (dx > 0 && x + WIDTH <= s.x && nextX + WIDTH > s.x) nextX = s.x - WIDTH;
    if (dx < 0 && x - WIDTH >= s.x + s.w && nextX - WIDTH < s.x + s.w) nextX = s.x + s.w + WIDTH;
  }
  x = nextX;
  const prevFoot = y + FEET, prevHead = y - HEAD;
  vy = Math.min(14, vy + GRAVITY);
  let nextY = y + vy;
  grounded = false;
  for (const s of STONES) {
    if (x + WIDTH <= s.x || x - WIDTH >= s.x + s.w) continue;
    if (vy >= 0 && prevFoot <= s.y + 3 && nextY + FEET >= s.y) {
      nextY = s.y - FEET; vy = 0; grounded = true;
    } else if (vy < 0 && prevHead >= s.y + s.h - 2 && nextY - HEAD < s.y + s.h) {
      nextY = s.y + s.h + HEAD; vy = 0;
    }
  }
  if (nextY + FEET > 555) return { ...SPAWN[hero] };
  return { x, y: nextY, vy, grounded };
}

function Character({ kind, x, y, selected }: { kind: Hero; x: number; y: number; selected: boolean }) {
  const fire = kind === "fireboy";
  const color = fire ? "#ef5a3b" : "#4aaef2", edge = fire ? "#ffd06f" : "#d8f5ff";
  return <g transform={`translate(${x} ${y})`} role="img" aria-label={fire ? "Fireboy" : "Watergirl"}>
    <ellipse cy="20" rx="18" ry="4" fill="#000" opacity=".36" />
    {selected && <><ellipse cy="20" rx="22" ry="5" fill={color} opacity=".25"/><ellipse cy="20" rx="19" ry="4" fill="none" stroke={edge} strokeWidth="2"/></>}
    {fire ? <path d="M-15 -28Q-22 -39 -13 -51Q-12 -42 -5 -46Q-6 -58 4 -63Q4 -50 11 -53Q13 -44 18 -40Q24 -32 16 -22Z" fill={color} stroke={edge} strokeWidth="2"/> : <><path d="M12 -32Q19 -34 21 -27Q23 -20 18 -16Q14 -15 13 -19Q18 -23 16 -29Z" fill={color} stroke={edge} strokeWidth="1.7"/><circle cx="13" cy="-31" r="2.6" fill={edge}/></>}
    <circle cy="-23" r="15" fill={color} stroke={edge} strokeWidth="2.4"/>
    {!fire && <path d="M-11 -37Q-7 -43 -2 -38T7 -38T14 -37" fill="none" stroke="#dff6ff" strokeWidth="2"/>}
    <ellipse cx="-5" cy="-25" rx="2.7" ry="4" fill="#fff"/><ellipse cx="5" cy="-25" rx="2.7" ry="4" fill="#fff"/>
    <circle cx="-4" cy="-24" r="1.1" fill="#1f2937"/><circle cx="6" cy="-24" r="1.1" fill="#1f2937"/>
    <path d="M-3 -16Q0 -13 4 -16" fill="none" stroke={fire ? "#7f1d1d" : "#124b78"} strokeWidth="2" strokeLinecap="round"/>
    <path d="M0 -8V9M-8 -1L0 2L8 -1M-5 18L0 9L5 18" stroke={color} strokeWidth="4.7" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    {selected && <path d="M-7 -76L0 -69L7 -76" fill="none" stroke={edge} strokeWidth="2.7" strokeLinecap="round"/>}
  </g>;
}

function Doors() {
  return <g transform="translate(874 454)">
    <rect x="-42" y="-25" width="84" height="78" fill="#332d17" stroke="#a89752" strokeWidth="5"/>
    <rect x="-30" y="-13" width="25" height="56" fill="#4b242d" stroke="#ef5a3b" strokeWidth="2.5"/>
    <rect x="5" y="-13" width="25" height="56" fill="#183d63" stroke="#4aaef2" strokeWidth="2.5"/>
    <g transform="translate(-18 12)" stroke="#ef5a3b" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle r="6"/><path d="M4 -4L11 -11M6 -11H11V-6"/></g>
    <g transform="translate(18 11)" stroke="#4aaef2" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle cy="-3" r="6"/><path d="M0 3V13M-5 8H5"/></g>
  </g>;
}

const dust = Array.from({length:35},(_,i)=>({x:(i*173+41)%960+20,y:(i*97+45)%440+26,r:i%3===0?2.5:1.3}));

export default function LightTemple() {
  const [hero,setHero]=useState<Hero>("fireboy");
  const [started,setStarted]=useState(false);
  const [positions,setPositions]=useState<Party>(spawn);
  const [selectedHackathon,setSelectedHackathon]=useState(0);
  const players=useRef<Party>(spawn());
  const keys=useRef(new Set<string>());
  const jumpQueued=useRef(false);

  useEffect(()=>{
    if(!started) return;
    const down=(e:KeyboardEvent)=>{
      const key=e.key.toLowerCase();
      if(["arrowleft","arrowright","arrowup","a","d","w"," "].includes(key)) e.preventDefault();
      if(["arrowup","w"," "].includes(key)&&!e.repeat) jumpQueued.current=true;
      keys.current.add(key);
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());
    const clear=()=>{keys.current.clear();jumpQueued.current=false;};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
    let frame=0,last=0,accumulator=0;
    const tick=(timestamp:number)=>{
      if(!last) last=timestamp;
      accumulator+=Math.min(timestamp-last,50);last=timestamp;
      let changed=false;
      while(accumulator>=1000/60){
        const dx=Number(keys.current.has("d")||keys.current.has("arrowright"))-Number(keys.current.has("a")||keys.current.has("arrowleft"));
        players.current={...players.current,[hero]:stepPlayer(players.current[hero],dx,jumpQueued.current,hero)};
        jumpQueued.current=false;accumulator-=1000/60;changed=true;
      }
      if(changed)setPositions({...players.current});
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);clear();};
  },[started,hero]);

  const restart=()=>{const p=spawn();players.current=p;setPositions(p);keys.current.clear();jumpQueued.current=false;setStarted(true);};
  const { data: hackathonRows, loading, error } = usePortfolioData<HackathonRow>("hackathons");
  const hackathons = hackathonRows.map(h => ({
    title: h.title, summary: h.summary, award: h.award,
    details: h.full_description, technologies: h.tech_stack ?? [],
    github: h.repo_url, demo: h.demo_url,
  }));
  const current=hackathons[selectedHackathon];

  return <main className="min-h-screen bg-[#11100a] px-3 py-6 text-[#f4ead0] sm:px-7" style={{fontFamily:"Inter,system-ui,sans-serif"}}>
    <div className="mx-auto max-w-[1240px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[.18em] text-[#d2bc7b]">
        <Link href="/play/crystal" className="hover:text-white">← Crystal Temple</Link><span>Chapter IV · Light Temple</span><a href="#hackathon-gallery" className="hover:text-white">Browse hackathons ↓</a>
      </div>
      <div className="overflow-hidden border-[7px] border-[#706342] bg-[#231f13] shadow-[0_16px_65px_#000a]">
        <svg viewBox="0 0 1000 560" width="100%" role="img" aria-label="Light Temple cave with warm amber stone, sunbeams, mirrors, platforms and Fireboy and Watergirl" style={{display:"block"}}>
          <defs>
            <style>{`
              @keyframes lightDust {0%,100%{opacity:.22}50%{opacity:.8}}
              @keyframes beamGlow {0%,100%{opacity:.55}50%{opacity:.85}}
              .light-dust{animation:lightDust 3.2s ease-in-out infinite}
              .light-beam{animation:beamGlow 3.5s ease-in-out infinite}
              @media(prefers-reduced-motion:reduce){.light-dust,.light-beam{animation:none}}
            `}</style>
            <linearGradient id="ltCave" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#16150f"/><stop offset=".52" stopColor="#393222"/><stop offset="1" stopColor="#1c1a13"/></linearGradient>
            <linearGradient id="ltStone" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#aa9a6b"/><stop offset=".2" stopColor="#817453"/><stop offset="1" stopColor="#47402c"/></linearGradient>
            <radialGradient id="ltHalo"><stop stopColor="#fff2b4" stopOpacity=".5"/><stop offset="1" stopColor="#ffe7a0" stopOpacity="0"/></radialGradient>
            <pattern id="ltTiles" width="70" height="44" patternUnits="userSpaceOnUse"><rect width="70" height="44" fill="#29271a"/><path d="M0 0H70M0 22H70M35 0V22M0 22V44M70 22V44" stroke="#4b432c" strokeWidth="1.5" opacity=".7"/></pattern>
          </defs>
          <rect width="1000" height="560" fill="url(#ltCave)"/>
          <rect width="1000" height="560" fill="url(#ltTiles)" opacity=".7"/>
          <path d="M0 0H1000V82L930 66 856 95 760 64 670 100 583 61 481 105 390 58 300 99 220 65 118 102 0 70Z" fill="#14140f"/>
          {[155,435,726,916].map((x,i)=><g key={x} opacity=".25"><path d={`M${x-66} 435V190Q${x-66} 121 ${x} 122Q${x+66} 121 ${x+66} 190V435Z`} fill="#12110d" stroke="#a99b67" strokeWidth="8"/><path d={`M${x-48} 420V190Q${x-48} 142 ${x} 142Q${x+48} 142 ${x+48} 190V420`} fill="none" stroke="#d5c291" strokeWidth="2"/></g>)}
          {/* Three beams meeting three mirror stations. Decorative for this skeleton. */}
          <g className="light-beam" pointerEvents="none">
            <path d="M200 0L388 328L430 328L224 0Z" fill="#f8d982" opacity=".15"/>
            <path d="M770 0L690 397L723 397L800 0Z" fill="#fff3bd" opacity=".12"/>
            <path d="M800 0L620 152L925 245Z" fill="#efd080" opacity=".07"/>
          </g>
          <ellipse cx="450" cy="214" rx="245" ry="185" fill="url(#ltHalo)" opacity=".4"/>
          {dust.map((p,i)=><circle key={i} className="light-dust" cx={p.x} cy={p.y} r={p.r} fill="#f9e3a1" style={{animationDelay:`-${(i%8)*.42}s`}}/>)}
          {STONES.map((p,i)=><g key={i}><rect x={p.x} y={p.y} width={p.w} height={p.h} fill="url(#ltStone)" stroke="#2a271c" strokeWidth="3"/><rect x={p.x} y={p.y} width={p.w} height="7" fill="#b4a575"/><path d={`M${p.x+24} ${p.y+12}v${p.h-13}M${p.x+p.w/2} ${p.y+12}v${p.h-13}M${p.x+p.w-25} ${p.y+12}v${p.h-13}`} stroke="#4c422c" strokeWidth="2" opacity=".7"/></g>)}
          {[{x:151,y:372},{x:434,y:306},{x:748,y:376}].map((station,i)=><g key={i} transform={`translate(${station.x} ${station.y})`}>
            <rect x="-24" y="-8" width="48" height="12" rx="2" fill="#64553b" stroke="#d5c083" strokeWidth="2"/>
            <path d="M-18 -13L16 -41L22 -34L-12 -6Z" fill="#d9c48c" stroke="#fff2bf" strokeWidth="2"/>
            <circle cx="0" cy="-25" r="28" fill="url(#ltHalo)" opacity=".6"/>
            <text x="0" y="-54" textAnchor="middle" fontSize="12" fontWeight="700" fill="#f8df9a">{i+1}</text>
          </g>)}
          <rect x="265" y="509" width="72" height="51" fill="#653522"/><path d="M265 511q12-9 24 0t24 0t24 0" fill="none" stroke="#c78049" strokeWidth="4"/>
          <rect x="527" y="509" width="70" height="51" fill="#294d52"/><path d="M527 511q12-9 24 0t24 0t22 0" fill="none" stroke="#69b5bf" strokeWidth="4"/>
          <Doors/>
          <Character kind="fireboy" x={positions.fireboy.x} y={positions.fireboy.y} selected={hero==="fireboy"}/>
          <Character kind="watergirl" x={positions.watergirl.x} y={positions.watergirl.y} selected={hero==="watergirl"}/>
          <path d="M0 0H1000V560H0Z" stroke="#17150e" strokeWidth="25" fill="none"/><path d="M12 12H988V548H12Z" stroke="#8e825d" strokeWidth="2" fill="none" opacity=".6"/>
          <rect x="25" y="20" width="310" height="50" fill="#14130edc" stroke="#a28f60" strokeWidth="2"/>
          <text x="43" y="42" fill="#f7ebd0" fontSize="12" letterSpacing="3">ESHA&apos;S ADVENTURE</text>
          <text x="43" y="59" fill="#deca8d" fontSize="11" letterSpacing="1.4">04 / THE LIGHT TEMPLE</text>
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#6e603f] bg-[#242013] p-4">
        <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#e1cc91]">Character selection</p><p className="mt-1 text-xs text-[#c6ba97]">A / D or ← / → to walk · W / ↑ / Space to jump</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={hero==="fireboy"} onClick={()=>setHero("fireboy")} className={`border px-4 py-2 text-sm ${hero==="fireboy"?"border-[#ff9573] bg-[#682a24]":"border-[#8f805d] bg-[#302a1d]"}`}>Fireboy</button>
          <button type="button" aria-pressed={hero==="watergirl"} onClick={()=>setHero("watergirl")} className={`border px-4 py-2 text-sm ${hero==="watergirl"?"border-[#9ceeff] bg-[#235575]":"border-[#8f805d] bg-[#302a1d]"}`}>Watergirl</button>
          <button type="button" onClick={restart} className="border border-[#ebdca8] bg-[#ddc68c] px-4 py-2 text-sm font-semibold text-[#262012]">{started?"Restart Level ↻":"Enter Temple →"}</button>
        </div>
      </div>
      <section id="hackathon-gallery" className="mt-8 border border-[#786942] bg-[#201c12] p-5 sm:p-7" aria-labelledby="hackathons-title">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#d6bd77]">Beyond the brief</p><h2 id="hackathons-title" className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Hackathons & Wins</h2></div><Link href="/play/crystal" className="border border-[#a18f61] px-4 py-2 text-sm text-[#f2dfad] hover:bg-[#39301b]">Explore projects ↗</Link></div>
        {loading && <p role="status" className="mt-4">Loading hackathons…</p>}
        {error && <p role="alert" className="mt-4">Could not load hackathons: {error}</p>}
        {!loading && !error && hackathons.length===0 ? <p className="mt-5 border border-dashed border-[#826f43] bg-[#292315] p-6 text-sm text-[#e2d1a3]">Add your confirmed hackathons to your Supabase hackathons table.</p> : <>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Choose a hackathon">{hackathons.map((h,i)=><button key={`${h.title}-${i}`} type="button" onClick={()=>setSelectedHackathon(i)} aria-pressed={selectedHackathon===i} className={`border p-4 text-left transition-colors ${selectedHackathon===i?"border-[#f1d58e] bg-[#594926]":"border-[#756541] bg-[#302819] hover:bg-[#40331c]"}`}><span className="text-xs text-[#e4cf9a]">LIGHT {String(i+1).padStart(2,"0")}</span><span className="mt-2 block font-semibold text-white">{h.title}</span>{h.award && <span className="mt-2 block text-xs text-[#ead093]">{h.award}</span>}</button>)}</div>
          {current && <article className="mt-4 border border-[#76643c] bg-[#17140d] p-5" aria-live="polite"><h3 className="text-xl font-bold text-white">{current.title}</h3>{current.award && <p className="mt-2 text-sm font-semibold text-[#ead093]">{current.award}</p>}<p className="mt-3 text-sm leading-7 text-[#e5dac0]">{current.summary}</p>{current.details && <p className="mt-2 text-sm leading-7 text-[#c9be9f]">{current.details}</p>}<div className="mt-4 flex flex-wrap gap-2">{current.technologies.map(t=><span key={t} className="border border-[#786742] bg-[#352a17] px-3 py-1 text-xs text-[#f2dfae]">{t}</span>)}</div><div className="mt-5 flex flex-wrap gap-4 text-sm">{current.github && <a href={current.github} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">GitHub ↗</a>}{current.demo && <a href={current.demo} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Demo ↗</a>}</div></article>}
        </>}
      </section>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-[#d8c28b]"><Link href="/play/crystal" className="underline underline-offset-4 hover:text-white">← Crystal Temple: Projects</Link><Link href="/portfolio#contact" className="underline underline-offset-4 hover:text-white">Contact →</Link></div>
      <p className="mt-4 text-center text-xs text-[#ae9c72]">Movement works. Mirror beams and doors are decorative for now; hackathon details are available without playing.</p>
    </div>
  </main>;
}
