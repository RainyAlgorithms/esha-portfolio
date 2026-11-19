"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePortfolioData } from "../hooks/usePortfolioData";

type ProjectRow = { id: number; title: string; summary: string; full_description: string | null; tech_stack: string[]; repo_url: string | null; demo_url: string | null; };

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
    <rect x="-42" y="-25" width="84" height="78" fill="#25192f" stroke="#8b67ad" strokeWidth="5"/>
    <rect x="-30" y="-13" width="25" height="56" fill="#4b242d" stroke="#ef5a3b" strokeWidth="2.5"/>
    <rect x="5" y="-13" width="25" height="56" fill="#183d63" stroke="#4aaef2" strokeWidth="2.5"/>
    <g transform="translate(-18 12)" stroke="#ef5a3b" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle r="6"/><path d="M4 -4L11 -11M6 -11H11V-6"/></g>
    <g transform="translate(18 11)" stroke="#4aaef2" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle cy="-3" r="6"/><path d="M0 3V13M-5 8H5"/></g>
  </g>;
}

const shards = Array.from({length:32},(_,i)=>({x:(i*173+41)%970+15,y:(i*97+45)%450+26,s:i%3===0?3:1.5}));

export default function CrystalTemple() {
  const [hero,setHero]=useState<Hero>("fireboy");
  const [started,setStarted]=useState(false);
  const [positions,setPositions]=useState<Party>(spawn);
  const [selectedProject,setSelectedProject]=useState(0);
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
  const { data: projectRows, loading, error } = usePortfolioData<ProjectRow>("projects");
  const projects = projectRows.map(p => ({
    title: p.title, summary: p.summary, details: p.full_description,
    technologies: p.tech_stack ?? [], github: p.repo_url, demo: p.demo_url,
  }));
  const current=projects[selectedProject];

  return <main className="min-h-screen bg-[#110d1a] px-3 py-6 text-[#efe6ff] sm:px-7" style={{fontFamily:"Inter,system-ui,sans-serif"}}>
    <div className="mx-auto max-w-[1240px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[.18em] text-[#c4a9e8]">
        <Link href="/play/ice" className="hover:text-white">← Ice Temple</Link><span>Chapter III · Crystal Temple</span><a href="#project-gallery" className="hover:text-white">View projects ↓</a>
      </div>
      <div className="overflow-hidden border-[7px] border-[#5d4578] bg-[#1b1429] shadow-[0_16px_65px_#000a]">
        <svg viewBox="0 0 1000 560" width="100%" role="img" aria-label="Purple Crystal Temple with stone platforms, glowing crystal portals and two characters" style={{display:"block"}}>
          <defs>
            <style>{`
              @keyframes crystalFloat{0%,100%{transform:translateY(0);opacity:.68}50%{transform:translateY(-7px);opacity:1}}
              @keyframes portalBreathe{0%,100%{opacity:.66}50%{opacity:1}}
              .crystal-float{animation:crystalFloat 3.1s ease-in-out infinite}
              .crystal-portal{animation:portalBreathe 2.4s ease-in-out infinite}
              @media(prefers-reduced-motion:reduce){.crystal-float,.crystal-portal{animation:none}}
            `}</style>
            <linearGradient id="crCave" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#0c0b19"/><stop offset=".6" stopColor="#2b2042"/><stop offset="1" stopColor="#15101f"/></linearGradient>
            <linearGradient id="crStone" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a99ab5"/><stop offset=".22" stopColor="#796988"/><stop offset="1" stopColor="#40364f"/></linearGradient>
            <radialGradient id="crPortal"><stop stopColor="#bb95fc" stopOpacity=".85"/><stop offset=".55" stopColor="#7449c9" stopOpacity=".35"/><stop offset="1" stopColor="#6237b5" stopOpacity="0"/></radialGradient>
            <pattern id="crTiles" width="70" height="44" patternUnits="userSpaceOnUse"><rect width="70" height="44" fill="#261b39"/><path d="M0 0H70M0 22H70M35 0V22M0 22V44M70 22V44" stroke="#4c3a60" strokeWidth="1.6" opacity=".7"/></pattern>
          </defs>
          <rect width="1000" height="560" fill="url(#crCave)"/>
          <rect width="1000" height="560" fill="url(#crTiles)" opacity=".75"/>
          <path d="M0 0H1000V82L930 66 856 95 760 64 670 100 583 61 481 105 390 58 300 99 220 65 118 102 0 70Z" fill="#100d1e"/>
          {[155,435,726,916].map((x,i)=><g key={x} opacity=".3"><path d={`M${x-66} 435V190Q${x-66} 121 ${x} 122Q${x+66} 121 ${x+66} 190V435Z`} fill="#0d0a19" stroke="#9b80bb" strokeWidth="8"/><path d={`M${x-48} 420V190Q${x-48} 142 ${x} 142Q${x+48} 142 ${x+48} 190V420`} fill="none" stroke="#b69ad3" strokeWidth="2"/></g>)}
          {shards.map((p,i)=><g key={i} className="crystal-float" style={{animationDelay:`-${(i%9)*.32}s`}}><path d={`M${p.x} ${p.y-p.s*2}l${p.s} ${p.s*2}l-${p.s} ${p.s*2}l-${p.s} -${p.s*2}Z`} fill={i%3===0?"#c59aff":"#8068b6"} opacity=".7"/></g>)}
          {STONES.map((p,i)=><g key={i}><rect x={p.x} y={p.y} width={p.w} height={p.h} fill="url(#crStone)" stroke="#272135" strokeWidth="3"/><rect x={p.x} y={p.y} width={p.w} height="7" fill="#b5a2ce"/><path d={`M${p.x+24} ${p.y+12}v${p.h-13}M${p.x+p.w/2} ${p.y+12}v${p.h-13}M${p.x+p.w-25} ${p.y+12}v${p.h-13}`} stroke="#3c3150" strokeWidth="2" opacity=".7"/>{p.y<500&&[.22,.55,.82].map((v,j)=><path key={j} d={`M${p.x+p.w*v-5} ${p.y+p.h}l5 ${10+(i+j)%3*7}l7 -${10+(i+j)%3*7}`} fill="none" stroke="#886da8" strokeWidth="4"/>)}</g>)}
          {[{x:150,y:341},{x:437,y:275},{x:755,y:346}].map((portal,i)=><g key={i} className="crystal-portal" transform={`translate(${portal.x} ${portal.y})`}>
            <ellipse rx="52" ry="65" fill="url(#crPortal)"/>
            <path d="M-28 28V-23L0-48L28-23V28L0 45Z" fill="#2d1949" stroke="#ae81f5" strokeWidth="5"/>
            <path d="M-16 21V-17L0-34L16-17V21L0 31Z" fill="#7746bc" stroke="#d1a8ff" strokeWidth="2" opacity=".77"/>
            <path d="M-9 -12L0-26L9-12L0 19Z" fill="#b497f8" opacity=".7"/>
            <text y="-57" textAnchor="middle" fontSize="11" fontWeight="700" fill="#e6d4ff">{i+1}</text>
          </g>)}
          <rect x="265" y="509" width="72" height="51" fill="#51257d"/><path d="M265 511q12-9 24 0t24 0t24 0" fill="none" stroke="#b38be8" strokeWidth="4"/>
          <rect x="527" y="509" width="70" height="51" fill="#51257d"/><path d="M527 511q12-9 24 0t24 0t22 0" fill="none" stroke="#b38be8" strokeWidth="4"/>
          <Doors/>
          <Character kind="fireboy" x={positions.fireboy.x} y={positions.fireboy.y} selected={hero==="fireboy"}/>
          <Character kind="watergirl" x={positions.watergirl.x} y={positions.watergirl.y} selected={hero==="watergirl"}/>
          <path d="M0 0H1000V560H0Z" stroke="#110e20" strokeWidth="25" fill="none"/><path d="M12 12H988V548H12Z" stroke="#8a70aa" strokeWidth="2" fill="none" opacity=".6"/>
          <rect x="25" y="20" width="310" height="50" fill="#0f0c1ddd" stroke="#6e538e" strokeWidth="2"/>
          <text x="43" y="42" fill="#eee1ff" fontSize="12" letterSpacing="3">ESHA&apos;S ADVENTURE</text>
          <text x="43" y="59" fill="#be9be4" fontSize="11" letterSpacing="1.4">03 / THE CRYSTAL TEMPLE</text>
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#6c527f] bg-[#20172e] p-4">
        <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#c9abea]">Character selection</p><p className="mt-1 text-xs text-[#c1afcf]">A / D or ← / → to walk · W / ↑ / Space to jump</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={hero==="fireboy"} onClick={()=>setHero("fireboy")} className={`border px-4 py-2 text-sm ${hero==="fireboy"?"border-[#ff9573] bg-[#682a24]":"border-[#75608f] bg-[#2c213d]"}`}>Fireboy</button>
          <button type="button" aria-pressed={hero==="watergirl"} onClick={()=>setHero("watergirl")} className={`border px-4 py-2 text-sm ${hero==="watergirl"?"border-[#9ceeff] bg-[#235575]":"border-[#75608f] bg-[#2c213d]"}`}>Watergirl</button>
          <button type="button" onClick={restart} className="border border-[#e6cdff] bg-[#d4b6f5] px-4 py-2 text-sm font-semibold text-[#231334]">{started?"Restart Level ↻":"Enter Temple →"}</button>
        </div>
      </div>
      <section id="project-gallery" className="mt-8 border border-[#72588d] bg-[#1b1428] p-5 sm:p-7" aria-labelledby="projects-title">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#bb99e3]">Explore the work</p><h2 id="projects-title" className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Featured Projects</h2></div><a href="https://github.com/RainyAlgorithms" target="_blank" rel="noopener noreferrer" className="rounded border border-[#a17abf] px-4 py-2 text-sm text-[#e8d6ff] hover:bg-[#382647]">View my GitHub ↗</a></div>
        {loading && <p role="status" className="mt-4">Loading projects…</p>}
        {error && <p role="alert" className="mt-4">Could not load projects: {error}</p>}
        {!loading && !error && projects.length===0 ? <div className="mt-5 border border-dashed border-[#72588d] bg-[#251b35] p-6 text-sm leading-7 text-[#d3c0e7]">The Crystal Temple is ready for your projects. Add your projects to the Supabase projects table.</div> : <>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Choose a project">{projects.map((p,i)=><button key={`${p.title}-${i}`} type="button" onClick={()=>setSelectedProject(i)} aria-pressed={selectedProject===i} className={`border p-4 text-left transition-colors ${selectedProject===i?"border-[#d6b3ff] bg-[#51396e]":"border-[#6a5083] bg-[#2a1f3b] hover:bg-[#392749]"}`}><span className="text-xs text-[#c6a4ed]">PORTAL {String(i+1).padStart(2,"0")}</span><span className="mt-2 block font-semibold text-white">{p.title}</span></button>)}</div>
          {current && <article className="mt-4 border border-[#6a5083] bg-[#110d1b] p-5" aria-live="polite"><h3 className="text-xl font-bold text-white">{current.title}</h3><p className="mt-3 text-sm leading-7 text-[#dccce9]">{current.summary}</p>{current.details && <p className="mt-2 text-sm leading-7 text-[#c6b2d9]">{current.details}</p>}<div className="mt-4 flex flex-wrap gap-2">{current.technologies.map(t=><span key={t} className="border border-[#65507d] bg-[#2b1d40] px-3 py-1 text-xs text-[#e7d7f8]">{t}</span>)}</div><div className="mt-5 flex gap-4 text-sm">{current.github && <a href={current.github} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">GitHub ↗</a>}{current.demo && <a href={current.demo} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Live demo ↗</a>}</div></article>}
        </>}
      </section>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-[#cbb4e8]"><Link href="/play/ice" className="underline underline-offset-4 hover:text-white">← Ice Temple: Skills</Link><Link href="/play/light" className="underline underline-offset-4 hover:text-white">Next: Hackathons →</Link></div>
      <p className="mt-4 text-center text-xs text-[#9f86bd]">Movement works. Portals and doors are currently decorative; project cards are accessible without playing.</p>
    </div>
  </main>;
}
