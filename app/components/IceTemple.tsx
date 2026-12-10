"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePortfolioData } from "../hooks/usePortfolioData";

type SkillRow = { id: number; category: string; items: string[]; sort_order: number; };
// The exact small, single-fill diamonds used in the Forest Temple.
// Purely visual in v2A; collection is added with the shared game engine later.
const DIAMONDS = [
  { id: "r1", x: 160, y: 342, color: "red" as const },
  { id: "b1", x: 425, y: 271, color: "blue" as const },
  { id: "r2", x: 645, y: 323, color: "red" as const },
  { id: "b2", x: 850, y: 191, color: "blue" as const },
  { id: "r3", x: 188, y: 180, color: "red" as const },
  { id: "b3", x: 716, y: 320, color: "blue" as const },
];

type Hero = "fireboy" | "watergirl";
type Surface = "stone" | "snow" | "ice" | "water";
type PoolState = "water" | "ice";
const TRANSFORM_POOL = { x: 274, y: 505, w: 206, h: 55 };
const GOO_POOL = { x: 520, y: 510, w: 64 };
type Position = { x: number; y: number; vx: number; vy: number; grounded: boolean; surface: Surface };
type Party = Record<Hero, Position>;

type Stone = { x: number; y: number; w: number; h: number };
const STONES: Stone[] = [
  { x: 0, y: 505, w: 274, h: 55 },
  { x: 480, y: 505, w: 40, h: 55 },
  { x: 584, y: 505, w: 416, h: 55 },
  { x: 83, y: 369, w: 183, h: 26 },
  { x: 348, y: 300, w: 162, h: 27 },
  { x: 581, y: 351, w: 170, h: 26 },
  { x: 769, y: 219, w: 166, h: 26 },
  { x: 104, y: 209, w: 163, h: 25 },
];

// These rectangles match the visible frost and ice accents on the platforms.
// They are genuine gameplay surfaces, not merely decorations.
const SNOW_PATCHES = [
  { x: 83, end: 258, top: 369 },
  { x: 598, end: 735, top: 351 },
];
const ICE_PATCHES = [
  { x: 355, end: 501, top: 300 },
  { x: 785, end: 923, top: 219 },
];

// A walkable snowy ramp on the lower right. Fireboy cannot go uphill on it;
// Watergirl climbs without jumping. Its visible shape is added in the SVG.
const SNOW_SLOPE = { startX: 706, endX: 794, startY: 505, endY: 451 };
const slopeHeight = (x: number) => SNOW_SLOPE.startY +
  (SNOW_SLOPE.endY - SNOW_SLOPE.startY) *
  ((x - SNOW_SLOPE.startX) / (SNOW_SLOPE.endX - SNOW_SLOPE.startX));

const SPAWN: Party = {
  fireboy: { x: 112, y: 485, vx: 0, vy: 0, grounded: true, surface: "stone" },
  watergirl: { x: 172, y: 485, vx: 0, vy: 0, grounded: true, surface: "stone" },
};
const makeSpawn = (): Party => ({ fireboy: { ...SPAWN.fireboy }, watergirl: { ...SPAWN.watergirl } });
// Doors are placed on the lower-right stone, with one exit for each hero.
const EXIT_X: Record<Hero, number> = { fireboy: 845, watergirl: 880 };
const GEM_OWNER: Record<"red" | "blue", Hero> = { red: "fireboy", blue: "watergirl" };
type CompanionState = { lastX: number; stuck: number; jumpWait: number };
const newCompanions = (): Record<Hero, CompanionState> => ({
  fireboy: { lastX: SPAWN.fireboy.x, stuck: 0, jumpWait: 0 },
  watergirl: { lastX: SPAWN.watergirl.x, stuck: 0, jumpWait: 0 },
});

function atExit(p: Position, kind: Hero): boolean {
  return p.grounded && Math.abs(p.x - EXIT_X[kind]) < 13 &&
    Math.abs(p.y + FEET - 505) < 7;
}

// An independent, deterministic companion controller. Its route goes over
// the water, goo, and Fireboy's forbidden snowy ramp. Ice controls are still
// applied by stepPlayer, so the companion obeys the same physics as the user.
function companionInput(p: Position, kind: Hero, state: CompanionState): { input: number; jump: boolean } {
  if (atExit(p, kind)) return { input: 0, jump: false };
  const feet = p.y + FEET;
  const moved = Math.abs(p.x - state.lastX);
  state.stuck = moved < .12 && p.grounded ? state.stuck + 1 : 0;
  state.lastX = p.x;
  if (state.jumpWait > 0) state.jumpWait--;

  // Three gaps, plus the uphill slope that Fireboy must jump over.
  // Jump near the lip of each obstacle while on ordinary stone.
  const shouldJump = p.grounded && p.surface === "stone" && state.jumpWait === 0 && (
    (p.x >= 211 && p.x <= 254 && feet > 475) ||
    (p.x >= 468 && p.x <= 503 && feet > 475) ||
    (kind === "fireboy" && p.x >= 655 && p.x <= 706 && feet > 470)
  );
  if (shouldJump) state.jumpWait = 25;

  // Return toward the individual exit if the AI overshoots.
  const dx = EXIT_X[kind] - p.x;
  let input = Math.abs(dx) < 2.5 ? 0 : (dx > 0 ? 1 : -1);
  // When already falling over an elevated ledge, keep moving toward the door.
  // A stuck recovery jump is possible only from regular stone.
  const recovery = state.stuck > 35 && p.grounded && p.surface === "stone";
  if (recovery) { state.jumpWait = 25; state.stuck = 0; }
  return { input, jump: shouldJump || recovery };
}

const PLAYER_W = 11;
const FEET = 20;
const HEAD = 69;
const SPEED = 3.5;
const GRAVITY = 0.6;
const JUMP = -13.2;

// Do not solidify a pool around a character already submerged in it.
// Characters standing on its surface do not count as submerged.
function submergedInPool(p: Position) {
  return p.x + PLAYER_W > TRANSFORM_POOL.x + 3 &&
    p.x - PLAYER_W < TRANSFORM_POOL.x + TRANSFORM_POOL.w - 3 &&
    p.y + FEET > TRANSFORM_POOL.y + 5 &&
    p.y - 25 < TRANSFORM_POOL.y + TRANSFORM_POOL.h;
}


function surfaceAt(x: number, feet: number): Surface {
  if (x >= SNOW_SLOPE.startX && x <= SNOW_SLOPE.endX && Math.abs(feet - slopeHeight(x)) < 5) return "snow";
  if (SNOW_PATCHES.some(p => x >= p.x && x <= p.end && Math.abs(feet - p.top) < 5)) return "snow";
  if (ICE_PATCHES.some(p => x >= p.x && x <= p.end && Math.abs(feet - p.top) < 5)) return "ice";
  return "stone";
}

function stepPlayer(p: Position, input: number, jump: boolean, hero: Hero, pool: PoolState): Position {
  let { x, y, vx, vy, grounded, surface } = p;

  // The ground the character is currently standing on determines traction.
  // Fireboy glides and builds speed on snow/ice; Watergirl proceeds carefully.
  // Neither character can launch a jump from either frozen surface.
  if (jump && grounded && surface === "stone") {
    vy = JUMP;
    grounded = false;
  }

  if (!grounded || surface === "stone") {
    vx = input * SPEED;
  } else if (hero === "fireboy") {
    const maxSpeed = surface === "ice" ? 6.2 : 5.4;
    vx = input ? Math.max(-maxSpeed, Math.min(maxSpeed, vx + input * 0.31)) : vx * 0.978;
    if (Math.abs(vx) < 0.035) vx = 0;
  } else {
    const maxSpeed = surface === "ice" ? 1.45 : 1.85;
    vx = input ? Math.max(-maxSpeed, Math.min(maxSpeed, vx + input * 0.38)) : vx * 0.60;
    if (Math.abs(vx) < 0.035) vx = 0;
  }

  let nx = Math.max(27, Math.min(973, x + vx));
  if (nx === 27 || nx === 973) vx = 0;

  // Block Fireboy from entering the uphill snowy ramp while walking on the
  // ground. Watergirl may ascend it; Fireboy can still jump over the ramp
  // *from normal stone*, as in the original game's different abilities.
  const feet = y + FEET;
  if (hero === "fireboy" && grounded && feet >= SNOW_SLOPE.startY - 4 &&
      x < SNOW_SLOPE.startX && nx >= SNOW_SLOPE.startX) {
    nx = SNOW_SLOPE.startX - 1;
    vx = 0;
  }
  if (hero === "fireboy" && grounded && surface === "snow" &&
      x >= SNOW_SLOPE.startX && x <= SNOW_SLOPE.endX && nx > x) {
    nx = x;
    vx = 0;
  }

  // Platform edge collisions are retained for the floor stones.
  // Elevated platforms are one-way: this lets players jump up to them.
  for (const s of STONES) {
    if (s.y < 500 || y + FEET <= s.y + 2 || y - HEAD >= s.y + s.h - 2) continue;
    if (vx > 0 && x + PLAYER_W <= s.x && nx + PLAYER_W > s.x) { nx = s.x - PLAYER_W; vx = 0; }
    if (vx < 0 && x - PLAYER_W >= s.x + s.w && nx - PLAYER_W < s.x + s.w) { nx = s.x + s.w + PLAYER_W; vx = 0; }
  }

  const oldFeet = feet;
  x = nx;
  vy = Math.min(14, vy + GRAVITY);
  let ny = y + vy;
  grounded = false;
  surface = "stone";

  for (const s of STONES) {
    if (x + PLAYER_W <= s.x || x - PLAYER_W >= s.x + s.w) continue;
    if (vy >= 0 && oldFeet <= s.y + 3 && ny + FEET >= s.y) {
      ny = Math.min(ny, s.y - FEET);
      vy = 0;
      grounded = true;
      surface = surfaceAt(x, s.y);
    }
  }

  // Only Watergirl can ascend the snowy slope. Treat it as a walkable surface
  // with a changing height, without requiring (or permitting) a jump.
  if (x >= SNOW_SLOPE.startX && x <= SNOW_SLOPE.endX) {
    const rampY = slopeHeight(x);
    const onRamp = oldFeet >= rampY - 6 && oldFeet <= SNOW_SLOPE.startY + 5;
    if (hero === "watergirl" && p.grounded && onRamp &&
        (p.surface === "snow" || Math.abs(oldFeet - SNOW_SLOPE.startY) < 7)) {
      ny = rampY - FEET;
      vy = 0;
      grounded = true;
      surface = "snow";
    } else if (vy >= 0 && oldFeet <= rampY + 2 && ny + FEET >= rampY) {
      ny = rampY - FEET;
      vy = 0;
      grounded = true;
      surface = "snow";
    }
  }

  // The water/ice pool is independent of snow and its snowy slope.
  // Watergirl can cross liquid water; Fireboy needs the frozen bridge.
  const crossesPool = x + PLAYER_W > TRANSFORM_POOL.x &&
    x - PLAYER_W < TRANSFORM_POOL.x + TRANSFORM_POOL.w;
  if (crossesPool && vy >= 0 && oldFeet <= TRANSFORM_POOL.y + 4 &&
      ny + FEET >= TRANSFORM_POOL.y) {
    if (pool === "water" && hero === "fireboy") return { ...SPAWN[hero] };
    ny = Math.min(ny, TRANSFORM_POOL.y - FEET);
    vy = 0;
    grounded = true;
    surface = pool === "ice" ? "ice" : "water";
  }

  // The glossy black goo always resets either character.
  const crossesGoo = x + PLAYER_W > GOO_POOL.x &&
    x - PLAYER_W < GOO_POOL.x + GOO_POOL.w;
  if (crossesGoo && vy >= 0 && oldFeet <= GOO_POOL.y + 4 &&
      ny + FEET >= GOO_POOL.y) return { ...SPAWN[hero] };

  if (ny + FEET > 558) return { ...SPAWN[hero] };
  return { x, y: ny, vx, vy, grounded, surface };
}

function Character({ kind, x, y, selected }: { kind: Hero; x: number; y: number; selected: boolean }) {
  const fire = kind === "fireboy";
  const fill = fire ? "#ef5a3b" : "#4aaef2";
  const edge = fire ? "#ffd06f" : "#d8f5ff";
  return (
    <g transform={`translate(${x} ${y})`} aria-label={fire ? "Fireboy" : "Watergirl"} role="img">
      <ellipse cy="20" rx="17" ry="4" fill="#08131d" opacity=".3" />
      {selected && <><ellipse cy="20" rx="21" ry="5" fill={fill} opacity=".24" /><ellipse cy="20" rx="19" ry="4" fill="none" stroke={edge} strokeWidth="1.7" /></>}
      {fire ? (
        <path d="M-15 -28Q-22 -39 -13 -51Q-12 -42 -5 -46Q-6 -58 4 -63Q4 -50 11 -53Q13 -44 18 -40Q24 -32 16 -22Z" fill={fill} stroke={edge} strokeWidth="2" />
      ) : (
        <><path d="M12 -32 Q19 -34 21 -27 Q23 -20 18 -16 Q14 -15 13 -19 Q18 -23 16 -29 Z" fill={fill} stroke={edge} strokeWidth="1.7" /><circle cx="13" cy="-31" r="2.7" fill="#d8f5ff" /></>
      )}
      <circle cy="-23" r="15" fill={fill} stroke={edge} strokeWidth="2.4" />
      {!fire && <path d="M-11 -37Q-7 -43 -2 -38T7 -38T14 -37" fill="none" stroke="#dff6ff" strokeWidth="2.5" />}
      <ellipse cx="-5" cy="-25" rx="2.7" ry="4" fill="#fff" /><ellipse cx="5" cy="-25" rx="2.7" ry="4" fill="#fff" />
      <circle cx="-4" cy="-24" r="1.1" fill="#1f2937" /><circle cx="6" cy="-24" r="1.1" fill="#1f2937" />
      <path d="M-3 -16Q0 -13 4 -16" fill="none" stroke={fire ? "#7f1d1d" : "#124b78"} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M0 -8V9M-8 -1L0 2L8 -1M-5 18L0 9L5 18" stroke={fill} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {selected && <path d="M-7 -76L0 -69L7 -76" fill="none" stroke={edge} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

function Diamond({ x, y, color }: { x: number; y: number; color: "red" | "blue" }) {
  const fill = color === "red" ? "#dc3344" : "#368aff";
  return (
    <g transform={`translate(${x} ${y})`} role="img" aria-label={`${color} diamond`}>
      <g className="iceDiamond" style={{ filter: `drop-shadow(0 0 3px ${fill})` }}>
        <path d="M-6.5 -6 H6.5 L10 -1 L0 9 L-10 -1Z" fill={fill}/>
        <path d="M-3.7 -4.8 H-1.8" stroke="#fff" strokeWidth="1.25" strokeLinecap="round" opacity=".75"/>
      </g>
    </g>
  );
}

// Frost hangs from platform undersides and from the cavern ceiling.
function Icicles({ x, y, width, seed=0 }: { x: number; y: number; width: number; seed?: number }) {
  const count = Math.max(2, Math.floor(width / 32));
  return <g aria-hidden="true" pointerEvents="none">
    {Array.from({ length: count }, (_, i) => {
      const px = x + 12 + (i + 0.35) * ((width - 24) / count);
      const length = 7 + ((i * 7 + seed * 3) % 13);
      return <path key={i} d={`M${px-5} ${y} Q${px} ${y+3} ${px+6} ${y} L${px+1} ${y+length} Z`}
        fill={i%2 ? "#b3d3dc" : "#dcecf2"} stroke="#6a8495" strokeWidth=".9" opacity=".9"/>;
    })}
  </g>;
}

function Doors({ reached }: { reached: Record<Hero, boolean> }) {
  return <g transform="translate(863 452)">
    <rect x="-42" y="-25" width="84" height="78" fill="#708596" stroke="#384555" strokeWidth="5" />
    <rect x="-30" y="-13" width="25" height="56" fill={reached.fireboy ? "#c97057" : "#708596"} stroke="#ef5a3b" strokeWidth="2.5" />
    <rect x="5" y="-13" width="25" height="56" fill={reached.watergirl ? "#72bad6" : "#708596"} stroke="#4aaef2" strokeWidth="2.5" />
    <g transform="translate(-18 12)" stroke="#ef5a3b" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle r="6"/><path d="M4 -4L11 -11M6 -11H11V-6"/></g>
    <g transform="translate(18 11)" stroke="#4aaef2" strokeWidth="2.5" fill="none" strokeLinecap="round"><circle cy="-3" r="6"/><path d="M0 3V13M-5 8H5"/></g>
  </g>;
}

const snow = Array.from({ length: 22 }, (_, i) => ({ x: (i * 173 + 47) % 970 + 15, y: (i * 131 + 16) % 470 + 30, r: i % 5 === 0 ? 1.8 : .9, delay: (i % 12) * -.37 }));

export default function IceTemple() {
  const [hero, setHero] = useState<Hero>("fireboy");
  const [started, setStarted] = useState(false);
  const [positions, setPositions] = useState<Party>(makeSpawn);
  const [selectedGroup, setSelectedGroup] = useState(0);
  const selectedHeroRef = useRef<Hero>("fireboy");
  const companions = useRef(newCompanions());
  const collectedRef = useRef<Set<string>>(new Set());
  const reachedRef = useRef<Record<Hero, boolean>>({ fireboy: false, watergirl: false });
  const [collected, setCollected] = useState<string[]>([]);
  const [reached, setReached] = useState<Record<Hero, boolean>>({ fireboy: false, watergirl: false });
  const [complete, setComplete] = useState(false);
  const [sparkles, setSparkles] = useState<string[]>([]);
  const sparkleTimers = useRef<Record<string, number>>({});
  useEffect(() => { selectedHeroRef.current = hero; }, [hero]);
  const [pool, setPool] = useState<PoolState>("water");
  const poolRef = useRef<PoolState>("water");
  const [beam, setBeam] = useState<"blue" | "red" | null>(null);
  const [puzzleMessage, setPuzzleMessage] = useState("Blue light freezes the water. Red light melts the ice.");

  const applyLight = (colour: "blue" | "red") => {
    const next: PoolState = colour === "blue" ? "ice" : "water";
    if (next === poolRef.current) {
      setPuzzleMessage(next === "ice" ? "The water is already frozen." : "The ice is already melted.");
      return;
    }
    if (next === "ice" && Object.values(players.current).some(submergedInPool)) {
      setPuzzleMessage("Move both characters out of the water before freezing it.");
      return;
    }
    poolRef.current = next;
    setPool(next);
    setBeam(colour);
    setPuzzleMessage(next === "ice" ? "Blue light: water frozen into a solid ice bridge." : "Red light: ice melted back into water.");
  };
  const players = useRef<Party>(makeSpawn());
  const keys = useRef(new Set<string>());
  const jumpQueued = useRef(false);

  useEffect(() => {
    if (!started || complete) return;
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", "a", "d", "w", " "].includes(key)) e.preventDefault();
      if (["arrowup", "w", " "].includes(key) && !e.repeat) jumpQueued.current = true;
      keys.current.add(key);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => { keys.current.clear(); jumpQueued.current = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    let frame = 0;
    let last = 0;
    let accumulator = 0;
    const tick = (timestamp: number) => {
      if (!last) last = timestamp;
      accumulator += Math.min(timestamp - last, 50);
      last = timestamp;
      let stepped = false;
      while (accumulator >= 1000 / 60) {
        const left = keys.current.has("a") || keys.current.has("arrowleft");
        const right = keys.current.has("d") || keys.current.has("arrowright");
        const selected = selectedHeroRef.current;
        const other: Hero = selected === "fireboy" ? "watergirl" : "fireboy";
        const current = players.current;
        const selectedNext = reachedRef.current[selected]
          ? current[selected]
          : stepPlayer(current[selected], Number(right) - Number(left), jumpQueued.current, selected, poolRef.current);
        jumpQueued.current = false;
        const partnerControls = companionInput(current[other], other, companions.current[other]);
        const partnerNext = reachedRef.current[other]
          ? current[other]
          : stepPlayer(current[other], partnerControls.input, partnerControls.jump, other, poolRef.current);
        const next: Party = { ...current, [selected]: selectedNext, [other]: partnerNext };
        players.current = next;

        let gemsChanged = false;
        for (const gem of DIAMONDS) {
          if (collectedRef.current.has(gem.id)) continue;
          const pos = next[GEM_OWNER[gem.color]];
          if (Math.abs(pos.x - gem.x) < 23 && Math.abs(pos.y - 18 - gem.y) < 33) {
            collectedRef.current.add(gem.id);
            sparkleTimers.current[gem.id] = 25;
            gemsChanged = true;
          }
        }
        if (gemsChanged) {
          setCollected(Array.from(collectedRef.current));
        }
        let sparklesActive = false;
        for (const id of Object.keys(sparkleTimers.current)) {
          sparkleTimers.current[id]--;
          if (sparkleTimers.current[id] <= 0) delete sparkleTimers.current[id];
          else sparklesActive = true;
        }
        if (sparklesActive || gemsChanged) setSparkles(Object.keys(sparkleTimers.current));
        else if (Object.keys(sparkleTimers.current).length === 0) setSparkles(prev => prev.length ? [] : prev);

        const nextReached = { ...reachedRef.current };
        if (atExit(next.fireboy, "fireboy")) nextReached.fireboy = true;
        if (atExit(next.watergirl, "watergirl")) nextReached.watergirl = true;
        if (nextReached.fireboy !== reachedRef.current.fireboy || nextReached.watergirl !== reachedRef.current.watergirl) {
          reachedRef.current = nextReached;
          setReached(nextReached);
        }
        if (nextReached.fireboy && nextReached.watergirl) setComplete(true);
        accumulator -= 1000 / 60;
        stepped = true;
      }
      if (stepped) setPositions({ ...players.current });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); clear(); };
  }, [started, complete]);

  const restart = () => {
    const fresh = makeSpawn(); players.current = fresh; setPositions(fresh);
    poolRef.current = "water"; setPool("water"); setBeam(null);
    setPuzzleMessage("Blue light freezes the water. Red light melts the ice.");
    companions.current = newCompanions();
    collectedRef.current = new Set(); setCollected([]);
    reachedRef.current = { fireboy: false, watergirl: false };
    setReached({ fireboy: false, watergirl: false });
    sparkleTimers.current = {}; setSparkles([]); setComplete(false);
    setStarted(true); keys.current.clear(); jumpQueued.current = false;
  };
  const { data: skillRows, loading, error } = usePortfolioData<SkillRow>("skills");
  const SKILL_GROUPS = skillRows.map((s) => ({
    title: s.category, skills: s.items ?? []
  }));
  const group = SKILL_GROUPS[selectedGroup];

  return (
    <main className="min-h-screen bg-[#262832] px-3 py-6 text-[#edf1f6] sm:px-7" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      <div className="mx-auto max-w-[1240px]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[.18em] text-[#b9c3ce]">
          <Link href="/play" className="hover:text-white">← Forest Temple</Link><span>Chapter II · Ice Temple</span><Link href="/portfolio#skills" className="hover:text-white">Quick-view skills ↗</Link>
        </div>
        <div className="overflow-hidden border-[7px] border-[#525D7C] bg-[#4B4A57] shadow-[0_16px_65px_#000a]">
          <svg viewBox="0 0 1000 560" width="100%" role="img" aria-label="Ice Temple with large charcoal stone tiles, light icy tiled platforms, tiny icicles, diamonds, water and black goo, and Fireboy and Watergirl" style={{ display: "block" }}>
            <defs>
              <style>{`
                @keyframes iceFlurry { from { transform:translateY(-12px); opacity:.15 } 50% {opacity:.6} to {transform:translateY(12px);opacity:.12} }
                @keyframes forestDiamondPulse { 0%,28%,62%,100% {transform:scale(1);opacity:.88} 40% {transform:scale(1.22);opacity:1} 50% {transform:scale(1.06);opacity:1} }
                .iceSnow {animation:iceFlurry 4.6s ease-in-out infinite alternate}
                .iceDiamond {transform-box:fill-box;transform-origin:center;animation:forestDiamondPulse 1.8s ease-in-out infinite}
                @keyframes freezeFlash {from{opacity:.25;filter:brightness(1.7)} to{opacity:1;filter:brightness(1)}}
                .transformedPool {animation:freezeFlash .45s ease-out both}
                @media (prefers-reduced-motion:reduce){.iceSnow,.iceDiamond,.transformedPool{animation:none}}
              `}</style>
              {/* Large flat wall bricks with thin black joints. */}
              <pattern id="iceWallTiles" patternUnits="userSpaceOnUse" width="108" height="72">
                <rect width="108" height="72" fill="#4B4A57" />
                <path d="M0 .6H108 M0 36H108 M54 0V36 M0 36V72 M108 36V72" stroke="#111017" strokeWidth="1.2" fill="none" />
              </pattern>
              {/* Small rectangular platform bricks: flat #99AEC4 with uneven #525D7C joints. */}
              <pattern id="icePlatformTiles" patternUnits="userSpaceOnUse" width="42" height="24">
                <rect width="42" height="24" fill="#99AEC4" />
                <path d="M0 .7Q13 2 22 .7T42 .7 M0 12Q12 10 21 12T42 12 M21 0Q19 5 21 12 M0 12Q2 17 0 24 M42 12Q40 18 42 24" stroke="#525D7C" strokeWidth="1.7" fill="none" />
              </pattern>
              <linearGradient id="icePool" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d3f5ff"/><stop offset="1" stopColor="#277db4"/></linearGradient>
              <linearGradient id="blackGoo" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#575c69"/><stop offset=".24" stopColor="#15151b"/><stop offset="1" stopColor="#030408"/></linearGradient>
              <linearGradient id="solidIce" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e5f6fb"/><stop offset="1" stopColor="#88a9bf"/></linearGradient>
            </defs>
            <rect width="1000" height="560" fill="url(#iceWallTiles)" />
            {/* Restrained hanging ice crystals along the upper wall. */}
            <Icicles x={35} y={12} width={240} seed={2} />
            <Icicles x={355} y={12} width={190} seed={4} />
            <Icicles x={665} y={12} width={275} seed={3} />
            {/* A few small wall-grown crystals; distinct from snow. */}
            <g fill="url(#solidIce)" stroke="#7a99ad" strokeWidth="1" opacity=".9" aria-hidden="true">
              <path d="M16 159L36 169L17 194Z"/><path d="M17 175L44 183L17 205Z"/>
              <path d="M984 309L966 325L984 355Z"/><path d="M983 324L957 336L983 367Z"/>
              <path d="M347 291L354 276L359 295Z"/>
            </g>
            {snow.map((p,i)=><circle className="iceSnow" key={i} cx={p.x} cy={p.y} r={p.r} fill="#eaf7ff" opacity=".45" style={{animationDelay:`${p.delay}s`}}/>)}
            {STONES.map((p,i)=><g key={i}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="url(#icePlatformTiles)" stroke="#525D7C" strokeWidth="3" />
              <path d={`M${p.x+2} ${p.y+1}H${p.x+p.w-2}`} stroke="#dbe8f1" strokeWidth="2" opacity=".8" />
              {p.y<500 && <Icicles x={p.x} y={p.y+p.h} width={p.w} seed={i}/>}
            </g>)}
            {/* Snow, ice and the new snowy incline have different movement rules in v2B. */}
            <g aria-label="Snow patches" role="group">
              <path d="M76 369Q87 362 99 368Q117 360 137 369H246L258 369H76Z" fill="#f0f3f7" stroke="#b9c5d0" strokeWidth="1.4"/>
              <path d="M598 351Q611 345 629 350Q656 343 670 351H735" fill="none" stroke="#f2f5f8" strokeWidth="6" strokeLinecap="round"/>
              {/* The snowy incline is a real walkable slope for Watergirl only. */}
              <path d="M706 505 L794 451 L794 505 Z" fill="#e7eff5" stroke="#a4b4c5" strokeWidth="2"/>
              <path d="M706 505 L794 451" fill="none" stroke="#f7fbff" strokeWidth="5" strokeLinecap="round"/>
              <path d="M733 490l10 -2 M766 469l11 -2" stroke="#a8bfd0" strokeWidth="1.8" strokeLinecap="round"/>
            </g>
            <g aria-label="Ice patches" role="group">
              <rect x="355" y="298" width="146" height="5" fill="#c8eefa" opacity=".85"/>
              <rect x="785" y="217" width="138" height="5" fill="#c8eefa" opacity=".85"/>
            </g>
            {/* Light emitters target ONLY water/ice; snow is unchanged. */}
            <g aria-label="Blue freezing light emitter">
              <rect x="232" y="446" width="20" height="15" rx="3" fill="#2a526d" stroke="#9eddfc" strokeWidth="2" />
              <circle cx="242" cy="453" r="4" fill="#7ce7ff" />
              <path d="M242 453 L377 512" stroke="#4ccaff" strokeWidth="3.5" opacity={beam === "blue" ? .95 : .25} strokeDasharray={beam === "blue" ? undefined : "6 7"} />
            </g>
            <g aria-label="Red melting light emitter">
              <rect x="348" y="446" width="20" height="15" rx="3" fill="#683a44" stroke="#ffa88b" strokeWidth="2" />
              <circle cx="358" cy="453" r="4" fill="#ff8368" />
              <path d="M358 453 L377 512" stroke="#ff654a" strokeWidth="3.5" opacity={beam === "red" ? .95 : .25} strokeDasharray={beam === "red" ? undefined : "6 7"} />
            </g>
            <g key={pool} className="transformedPool" aria-label={pool === "ice" ? "Frozen water ice bridge" : "Liquid water pool"}>
              {pool === "water" ? <>
                <rect x="274" y="505" width="206" height="55" fill="url(#icePool)"/>
                <path d="M274 509 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#dcfaff" strokeWidth="3.5" fill="none"/>
              </> : <>
                <rect x="274" y="505" width="206" height="55" fill="url(#solidIce)" stroke="#d9f7ff" strokeWidth="2"/>
                <path d="M280 511H472 M290 525L315 509 M340 540L365 516 M395 551L420 536 M450 537L469 512" fill="none" stroke="#ffffff" strokeWidth="2" opacity=".7"/>
              </>}
            </g>
            <rect x="520" y="510" width="64" height="50" fill="url(#blackGoo)"/>
            <path d="M522 514 Q531 510 539 514 T558 514 T581 514" stroke="#a9abb8" strokeWidth="2.4" fill="none" opacity=".9"/>
            <path d="M530 527 Q540 523 553 526" stroke="#676b76" strokeWidth="1.5" fill="none" opacity=".65"/>
            {DIAMONDS.filter(gem => !collected.includes(gem.id)).map(gem =>
              <Diamond key={gem.id} x={gem.x} y={gem.y} color={gem.color}/>)}
            {DIAMONDS.filter(gem => sparkles.includes(gem.id)).map(gem =>
              <g key={`spark-${gem.id}`} transform={`translate(${gem.x} ${gem.y})`} pointerEvents="none">
                {[0, 60, 120, 180, 240, 300].map(angle =>
                  <path key={angle} d="M0 -10V-18" transform={`rotate(${angle})`}
                    stroke={gem.color === "red" ? "#ffc19d" : "#b5edff"}
                    strokeWidth="2" strokeLinecap="round" />)}
              </g>)}
            <Doors reached={reached}/>
            <Character kind="fireboy" x={positions.fireboy.x} y={positions.fireboy.y} selected={hero==="fireboy"}/>
            <Character kind="watergirl" x={positions.watergirl.x} y={positions.watergirl.y} selected={hero==="watergirl"}/>
            <path d="M0 0H1000V560H0Z" fill="none" stroke="#31313b" strokeWidth="25"/><path d="M12 12H988V548H12Z" fill="none" stroke="#708596" strokeWidth="2" opacity=".65"/>
            <rect x="25" y="20" width="288" height="50" fill="#30323dcc" stroke="#708596" strokeWidth="2"/>
            <text x="44" y="42" fill="#eaf9ff" fontSize="12" letterSpacing="3">ESHA&apos;S ADVENTURE</text>
            <text x="44" y="59" fill="#c9d9e5" fontSize="11" letterSpacing="1.4">02 / THE ICE TEMPLE</text>
          </svg>
          {complete && <div className="flex flex-col items-center justify-center gap-3 bg-[#192b3deF] p-6 text-center" role="status">
            <p className="text-xs uppercase tracking-[.22em] text-[#9bdcf1]">Chapter II complete</p>
            <h2 className="text-2xl font-semibold text-white">Together, through the ice!</h2>
            <p className="text-sm text-[#d5e9f3]">Both characters reached their exits · {collected.length}/{DIAMONDS.length} diamonds collected</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/play/crystal" className="border border-[#b3e5f6] bg-[#265674] px-4 py-2 text-sm font-semibold text-white">Visit Crystal Temple →</Link>
              <button type="button" onClick={restart} className="border border-[#a1baca] px-4 py-2 text-sm">Play again ↻</button>
            </div>
          </div>}
          {!started && <div className="bg-[#343847] px-3 py-2 text-center text-sm text-[#e0e8ed]">Select your character and choose Enter Temple to explore.</div>}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#708596] bg-[#303541] p-4">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#a8d8ee]">Character selection</p><p className="mt-1 text-xs text-[#b6d4e4]">A / D or ← / → to walk · W / ↑ / Space to jump from stone · No jumping on snow/ice · Partner plays automatically · Gems {collected.length}/{DIAMONDS.length} · Doors {Number(reached.fireboy) + Number(reached.watergirl)}/2</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={hero==="fireboy"} onClick={()=>setHero("fireboy")} className={`border px-4 py-2 text-sm ${hero==="fireboy" ? "border-[#ff9573] bg-[#682a24]" : "border-[#587b91] bg-[#1b3e53]"}`}>Fireboy</button>
            <button type="button" aria-pressed={hero==="watergirl"} onClick={()=>setHero("watergirl")} className={`border px-4 py-2 text-sm ${hero==="watergirl" ? "border-[#9ceeff] bg-[#235575]" : "border-[#587b91] bg-[#1b3e53]"}`}>Watergirl</button>
            <button type="button" onClick={restart} className="border border-[#d8f3ff] bg-[#b3dce8] px-4 py-2 text-sm font-semibold text-[#0b2130]">{started ? "Restart Level ↻" : "Enter Temple →"}</button>
          </div>
        </div>

        <section aria-label="Light transformation puzzle" className="mt-4 border border-[#708596] bg-[#303541] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#bedce9]">Water ↔ ice puzzle</p>
              <p className="mt-1 text-sm text-[#dcebf2]" role="status">{puzzleMessage}</p>
              <p className="mt-1 text-xs text-[#abc5d3]">Current pool: {pool === "ice" ? "Solid ice block (slippery, no jumping)" : "Liquid water (safe for Watergirl only)"}. Snow stays snow.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => applyLight("blue")} aria-pressed={pool === "ice"} className="border border-[#9ee7ff] bg-[#214f73] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2b6996]">❄ Blue light · Freeze</button>
              <button type="button" onClick={() => applyLight("red")} aria-pressed={pool === "water"} className="border border-[#ffa88b] bg-[#73342e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#93483c]">♨ Red light · Melt</button>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-lg border border-[#708596] bg-[#343844] p-5 sm:p-7" aria-label="Technical skills">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#a8d9eb]">Skills collection</p><h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">What I work with</h2></div><p className="max-w-md text-sm text-[#bdd5e1]">Select a category below to explore my skills. No gameplay is required.</p></div>
          {loading && <p role="status">Loading skills…</p>}
          {error && <p role="alert">Could not load skills: {error}</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Skill categories">
            {SKILL_GROUPS.map((s,i)=><button key={s.title} type="button" onClick={()=>setSelectedGroup(i)} aria-pressed={selectedGroup===i} className={`rounded border px-3 py-3 text-left text-sm font-semibold transition-colors ${selectedGroup===i?"border-[#d1f5ff] bg-[#28566c] text-white":"border-[#456b82] bg-[#17384c] text-[#c9e3ef] hover:bg-[#21475d]"}`}><span className="mr-2 text-[#8edcff]">◆</span>{s.title}</button>)}
          </div>
          <div className="mt-4 min-h-[110px] rounded border border-[#486e86] bg-[#0b2031] p-5" aria-live="polite">
            <h3 className="text-lg font-semibold text-white">{group?.title ?? "Select a skills category"}</h3>
            <div className="mt-3 flex flex-wrap gap-2">{(group?.skills ?? []).map(skill=><span key={skill} className="rounded border border-[#517e96] bg-[#1b4057] px-3 py-2 text-sm text-[#e1f7ff]">{skill}</span>)}</div>
          </div>
        </section>
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-[#b9d8e8]"><Link href="/play" className="underline underline-offset-4 hover:text-white">← Forest Temple: Experience</Link><Link href="/play/crystal" className="underline underline-offset-4 hover:text-white">Next: Projects →</Link></div>
        <p className="mt-4 text-center text-xs text-[#b6c4ce]">Gameplay v2D: match diamonds to characters, freeze/melt the water, and get both heroes to their exits. The companion moves independently. Skills are always accessible without playing.</p>
      </div>
    </main>
  );
}
