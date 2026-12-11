
"use client";

import { useEffect, useRef, useState } from "react";

type Hero = "fireboy" | "watergirl";

const platforms = [
  { x: 0, y: 512, w: 245, h: 48 },
  { x: 345, y: 512, w: 105, h: 48 },
  { x: 560, y: 512, w: 110, h: 48 },
  { x: 780, y: 512, w: 220, h: 48 },
  { x: 74, y: 392, w: 225, h: 25 },
  { x: 372, y: 332, w: 168, h: 25 },
  { x: 688, y: 397, w: 210, h: 25 },
  { x: 728, y: 245, w: 190, h: 24 },
  { x: 98, y: 242, w: 178, h: 24 },
];

type Position = { x: number; y: number; vy: number; grounded: boolean };
type Characters = Record<Hero, Position>;

const SPAWN: Characters = {
  fireboy: { x: 122, y: 492, vy: 0, grounded: true },
  watergirl: { x: 180, y: 492, vy: 0, grounded: true },
};

const PLAYER_HALF_WIDTH = 11;
const FEET_OFFSET = 20;
const TOP_OFFSET = 51;
const MOVE_SPEED = 3.5;
const GRAVITY = 0.6;
const JUMP_SPEED = -14.4;

const GEMS = [
  { id: "r1", x: 160, y: 214, color: "red" as const, owner: "fireboy" as Hero },
  { id: "b1", x: 227, y: 214, color: "blue" as const, owner: "watergirl" as Hero },
  { id: "b2", x: 448, y: 305, color: "blue" as const, owner: "watergirl" as Hero },
  { id: "r2", x: 492, y: 305, color: "red" as const, owner: "fireboy" as Hero },
  { id: "r3", x: 804, y: 219, color: "red" as const, owner: "fireboy" as Hero },
  { id: "b3", x: 844, y: 219, color: "blue" as const, owner: "watergirl" as Hero },
];

const DOOR_X: Record<Hero, number> = {
  fireboy: 835,
  watergirl: 869,
};

type AiState = {
  stage: number;
  stuck: number;
  lastX: number;
  lastY: number;
};

const createAiState = (): Record<Hero, AiState> => ({
  fireboy: {
    stage: 0,
    stuck: 0,
    lastX: SPAWN.fireboy.x,
    lastY: SPAWN.fireboy.y,
  },
  watergirl: {
    stage: 0,
    stuck: 0,
    lastX: SPAWN.watergirl.x,
    lastY: SPAWN.watergirl.y,
  },
});

// An authored route for the automatic companion.
function companionControls(
  pos: Position,
  kind: Hero,
  ai: AiState
): { left: boolean; right: boolean; jump: boolean } {
  const feet = pos.y + FEET_OFFSET;
  const moved = Math.abs(pos.x - ai.lastX) + Math.abs(pos.y - ai.lastY);

  ai.stuck = moved < 0.12 ? ai.stuck + 1 : 0;
  ai.lastX = pos.x;
  ai.lastY = pos.y;

  if (ai.stage <= 6 && pos.grounded && feet > 480) {
    if (pos.x < 200) ai.stage = 0;
    else if (pos.x > 370 && pos.x < 408) ai.stage = 2;
    else if (pos.x > 580 && pos.x < 628) ai.stage = 4;
    else if (pos.x > 800 && ai.stage < 6) ai.stage = 6;
  }

  switch (ai.stage) {
    case 0:
      if (pos.x >= 205 && pos.grounded) {
        ai.stage = 1;
        return { left: false, right: true, jump: true };
      }
      return { left: false, right: true, jump: false };

    case 1:
      if (pos.grounded && pos.x >= 359) ai.stage = 2;
      return { left: false, right: true, jump: false };

    case 2:
      if (pos.x >= 414 && pos.grounded) {
        ai.stage = 3;
        return { left: false, right: true, jump: true };
      }
      return { left: false, right: true, jump: false };

    case 3:
      if (pos.grounded && pos.x >= 570) ai.stage = 4;
      return { left: false, right: true, jump: false };

    case 4:
      if (pos.x >= 633 && pos.grounded) {
        ai.stage = 5;
        return { left: false, right: true, jump: true };
      }
      return { left: false, right: true, jump: false };

    case 5:
      if (pos.grounded && pos.x >= 793) ai.stage = 6;
      return { left: false, right: true, jump: false };

    case 6:
      if (pos.x >= 940 && pos.grounded) {
        ai.stage = 7;
        return { left: false, right: false, jump: true };
      }
      return { left: false, right: pos.x < 940, jump: false };

    case 7:
      if (feet < 391) ai.stage = 8;
      return { left: false, right: false, jump: false };

    case 8:
      if (
        pos.grounded &&
        feet < 415 &&
        Math.abs(pos.x - DOOR_X[kind]) < 13
      ) {
        ai.stage = 9;
      }
      return {
        left: pos.x > DOOR_X[kind] + 3,
        right: pos.x < DOOR_X[kind] - 3,
        jump: false,
      };

    default:
      return { left: false, right: false, jump: false };
  }
}

const atDoor = (pos: Position, kind: Hero) =>
  Math.abs(pos.x - DOOR_X[kind]) < 15 &&
  pos.y + FEET_OFFSET >= 390 &&
  pos.y + FEET_OFFSET <= 403 &&
  pos.grounded;

const HAZARDS: {
  x: number;
  w: number;
  y: number;
  kind: "water" | "goo" | "lava";
}[] = [
  { x: 245, w: 100, y: 508, kind: "water" },
  { x: 450, w: 110, y: 518, kind: "goo" },
  { x: 670, w: 110, y: 511, kind: "lava" },
];

const copySpawn = (): Characters => ({
  fireboy: { ...SPAWN.fireboy },
  watergirl: { ...SPAWN.watergirl },
});

function advancePlayer(
  current: Position,
  kind: Hero,
  left: boolean,
  right: boolean,
  jump: boolean
): Position {
  let { x, y, vy, grounded } = current;

  const dx = (Number(right) - Number(left)) * MOVE_SPEED;

  if (jump && grounded) {
    vy = JUMP_SPEED;
    grounded = false;
  }

  let nextX = Math.max(
    PLAYER_HALF_WIDTH + 15,
    Math.min(985 - PLAYER_HALF_WIDTH, x + dx)
  );

  // Horizontal platform collision.
  for (const p of platforms) {
    const top = y - TOP_OFFSET;
    const bottom = y + FEET_OFFSET;

    if (bottom <= p.y + 3 || top >= p.y + p.h - 2) continue;

    if (
      dx > 0 &&
      x + PLAYER_HALF_WIDTH <= p.x &&
      nextX + PLAYER_HALF_WIDTH > p.x
    ) {
      nextX = p.x - PLAYER_HALF_WIDTH;
    }

    if (
      dx < 0 &&
      x - PLAYER_HALF_WIDTH >= p.x + p.w &&
      nextX - PLAYER_HALF_WIDTH < p.x + p.w
    ) {
      nextX = p.x + p.w + PLAYER_HALF_WIDTH;
    }
  }

  x = nextX;

  const oldFeet = y + FEET_OFFSET;

  vy = Math.min(vy + GRAVITY, 13);

  let nextY = y + vy;
  grounded = false;

  // One-way elevated platforms.
  for (const p of platforms) {
    if (
      x + PLAYER_HALF_WIDTH <= p.x ||
      x - PLAYER_HALF_WIDTH >= p.x + p.w
    ) {
      continue;
    }

    if (
      vy >= 0 &&
      oldFeet <= p.y + 3 &&
      nextY + FEET_OFFSET >= p.y
    ) {
      nextY = Math.min(nextY, p.y - FEET_OFFSET);
      vy = 0;
      grounded = true;
    }
  }

  // Watergirl can enter water; Fireboy can enter lava.
  // Green goo is dangerous to both.
  for (const pool of HAZARDS) {
    if (
      x + PLAYER_HALF_WIDTH <= pool.x ||
      x - PLAYER_HALF_WIDTH >= pool.x + pool.w
    ) {
      continue;
    }

    if (
      vy >= 0 &&
      oldFeet <= pool.y + 4 &&
      nextY + FEET_OFFSET >= pool.y
    ) {
      const safe =
        (pool.kind === "water" && kind === "watergirl") ||
        (pool.kind === "lava" && kind === "fireboy");

      if (!safe) return { ...SPAWN[kind] };

      if (pool.y - FEET_OFFSET < nextY) {
        nextY = pool.y - FEET_OFFSET;
        vy = 0;
        grounded = true;
      }
    }
  }

  if (nextY + FEET_OFFSET > 555) {
    return { ...SPAWN[kind] };
  }

  return { x, y: nextY, vy, grounded };
}

function LeafVine({
  x,
  sway = 0,
}: {
  x: number;
  sway?: number;
}) {
  return (
    <g opacity="0.95">
      <path
        d={`M${x} 0 Q${x - 18 + sway} 98 ${x + 8} 170`}
        stroke="#1f4d2d"
        strokeWidth="7"
        fill="none"
      />
      {[42, 66, 92, 118, 143].map((y, i) => {
        const dir = i % 2 === 0 ? -1 : 1;

        return (
          <g
            key={y}
            transform={`translate(${x + dir * 10} ${y}) rotate(${dir * 18})`}
          >
            <path
              d="M0 0 C-8 -5 -14 -2 -18 6 C-11 10 -4 10 0 0Z"
              fill="#355f33"
            />
            <path
              d="M0 0 C8 -5 14 -2 18 6 C11 10 4 10 0 0Z"
              fill="#476f3e"
              opacity="0.9"
            />
          </g>
        );
      })}
    </g>
  );
}

function PlatformVines({
  x,
  y,
  w,
  h,
  index,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  index: number;
}) {
  const floor = y >= 500;
  const strands = Math.max(2, Math.floor(w / 85));

  return (
    <g aria-hidden="true" pointerEvents="none">
      <path
        d={`M${x + 8} ${y + 2} Q${x + w * 0.28} ${y - 6} ${
          x + w * 0.52
        } ${y + 2} T${x + w - 8} ${y + 2}`}
        fill="none"
        stroke="#234b2a"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {Array.from({ length: strands }, (_, j) => {
        const sx = x + 19 + ((j + 0.5) * (w - 38)) / strands;
        const length = floor
          ? Math.min(h - 12, 16 + (j % 2) * 7)
          : 26 + ((j + index) % 3) * 10;
        const bend = (j + index) % 2 ? 9 : -9;

        return (
          <g key={j}>
            <path
              d={`M${sx} ${y + 2} Q${sx + bend} ${
                y + length * 0.52
              } ${sx + bend * 0.45} ${y + length}`}
              stroke="#285330"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />

            {[0.32, 0.67].map((part, k) => {
              const lx = sx + bend * part * 0.65;
              const ly = y + length * part;
              const side = (k + j + index) % 2 ? 1 : -1;

              return (
                <g
                  key={k}
                  transform={`translate(${lx} ${ly}) scale(${side} 1)`}
                >
                  <path
                    d="M0 0 Q9 -11 19 -7 Q17 4 0 0Z"
                    fill="#355f33"
                    stroke="#21452b"
                    strokeWidth=".8"
                  />
                  <path
                    d="M1 0 Q10 -3 17 -7"
                    stroke="#587a47"
                    strokeWidth=".8"
                    fill="none"
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      <path
        d={`M${x + 3} ${y + 4} q-4 8 2 15 M${
          x + w - 3
        } ${y + 4} q4 8 -2 15`}
        stroke="#315b32"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

function Character({
  kind,
  x,
  y,
  selected,
}: {
  kind: Hero;
  x: number;
  y: number;
  selected: boolean;
}) {
  const fire = kind === "fireboy";
  const fill = fire ? "#ef5a3b" : "#4aaef2";
  const stroke = fire ? "#7f1d1d" : "#124b78";
  const accent = fire ? "#ffd06f" : "#d8f5ff";

  return (
    <g
      transform={`translate(${x} ${y})`}
      role="img"
      aria-label={fire ? "Fireboy" : "Watergirl"}
    >
      <ellipse
        cx="0"
        cy="20"
        rx="17"
        ry="3.5"
        fill="#000"
        opacity="0.28"
      />

      {selected && (
        <g>
          <ellipse
            cx="0"
            cy="20"
            rx="21"
            ry="5"
            fill={fill}
            opacity="0.22"
          />
          <ellipse
            cx="0"
            cy="20"
            rx="19"
            ry="4"
            fill="none"
            stroke={accent}
            strokeWidth="1.8"
            opacity="0.85"
          />
        </g>
      )}

      {fire ? (
        <g>
          <path
            d="M-15 -28 Q-22 -39 -13 -51 Q-12 -42 -5 -46 Q-6 -58 4 -63 Q4 -50 11 -53 Q13 -44 18 -40 Q24 -32 16 -22 Z"
            fill={fill}
            stroke={accent}
            strokeWidth="2"
          />
          <circle
            cx="0"
            cy="-23"
            r="15"
            fill={fill}
            stroke={accent}
            strokeWidth="2.4"
          />
        </g>
      ) : (
        <g>
          <circle
            cx="0"
            cy="-23"
            r="15"
            fill={fill}
            stroke={accent}
            strokeWidth="2.4"
          />
          <path
            d="M-11 -37 Q-7 -43 -2 -38 T7 -38 T14 -37"
            fill="none"
            stroke="#dff6ff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M12 -32 Q19 -34 21 -27 Q23 -20 18 -16 Q14 -15 13 -19 Q18 -23 16 -29 Z"
            fill={fill}
            stroke={accent}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle
            cx="13"
            cy="-31"
            r="2.7"
            fill="#d8f5ff"
            stroke="#124b78"
            strokeWidth="0.9"
          />
        </g>
      )}

      <ellipse cx="-5" cy="-25" rx="2.7" ry="4" fill="#fff" />
      <ellipse cx="5" cy="-25" rx="2.7" ry="4" fill="#fff" />
      <circle cx="-4" cy="-24" r="1.1" fill="#1f2937" />
      <circle cx="6" cy="-24" r="1.1" fill="#1f2937" />
      <path
        d="M-3 -16 Q0 -13 4 -16"
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      <path
        d="M0 -8 L0 9"
        stroke={fill}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M-8 -1 L0 2 L8 -1"
        stroke={fill}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M-5 18 L0 9 L5 18"
        stroke={fill}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {selected && (
        <path
          d="M-7 -76 L0 -69 L7 -76"
          fill="none"
          stroke={accent}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

function Gem({
  x,
  y,
  color,
}: {
  x: number;
  y: number;
  color: "red" | "blue";
}) {
  const fill = color === "red" ? "#dc3344" : "#368aff";

  return (
    <g
      transform={`translate(${x} ${y})`}
      role="img"
      aria-label={`${color} diamond`}
    >
      <g
        className="forest-gem-pulse"
        style={{ filter: `drop-shadow(0 0 3px ${fill})` }}
      >
        <path
          d="M-6.5 -6 H6.5 L10 -1 L0 9 L-10 -1Z"
          fill={fill}
        />
        <path
          d="M-3.7 -4.8 H-1.8"
          stroke="#fff"
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity=".75"
        />
      </g>
    </g>
  );
}

function ExitDoors({
  reached,
}: {
  reached: Record<Hero, boolean>;
}) {
  return (
    <g transform="translate(852 350)">
      <rect
        x="-40"
        y="-24"
        width="80"
        height="74"
        fill="#152c1f"
        stroke="#304d38"
        strokeWidth="6"
      />
      <rect
        x="-29"
        y="-13"
        width="24"
        height="54"
        fill={reached.fireboy ? "#bd4427" : "#471c18"}
        stroke="#ef5a3b"
        strokeWidth="2.6"
      />
      <rect
        x="5"
        y="-13"
        width="24"
        height="54"
        fill={reached.watergirl ? "#3189c4" : "#16364f"}
        stroke="#4aaef2"
        strokeWidth="2.6"
      />

      {reached.fireboy && (
        <path
          d="M-28 -12 V40 H-7 V-12Z"
          fill="#f89d63"
          opacity=".5"
        />
      )}

      {reached.watergirl && (
        <path
          d="M6 -12 V40 H27 V-12Z"
          fill="#8de0ff"
          opacity=".5"
        />
      )}

      <g transform="translate(-17 13)">
        <circle
          cx="0"
          cy="0"
          r="6"
          fill="none"
          stroke="#ef5a3b"
          strokeWidth="2.4"
        />
        <path
          d="M4 -4 L11 -11 M6 -11 H11 V-6"
          fill="none"
          stroke="#ef5a3b"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <g transform="translate(17 11)">
        <circle
          cx="0"
          cy="-2"
          r="6"
          fill="none"
          stroke="#4aaef2"
          strokeWidth="2.4"
        />
        <path
          d="M0 3 V12 M-4 8 H4"
          fill="none"
          stroke="#4aaef2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

function SmallSwitch() {
  return (
    <g transform="translate(756 403)">
      <rect
        x="-14"
        y="-7"
        width="28"
        height="8"
        fill="#36583d"
        stroke="#a3b18f"
        strokeWidth="2.2"
      />
      <rect
        x="-5"
        y="-17"
        width="10"
        height="10"
        rx="1.5"
        fill="#bc9f5b"
        stroke="#e7d9a5"
        strokeWidth="1.3"
      />
      <path
        d="M-2 -17 V-25"
        stroke="#d7c98a"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="-2" cy="-27" r="2.5" fill="#d9b55c" />
    </g>
  );
}

export default function GameScreen() {
  const [hero, setHero] = useState<Hero>("fireboy");
  const [started, setStarted] = useState(false);
  const [positions, setPositions] = useState<Characters>(copySpawn);

  const characters = useRef<Characters>(copySpawn());
  const pressed = useRef(new Set<string>());
  const jumpRequested = useRef(false);
  const selectedRef = useRef<Hero>(hero);
  const ai = useRef(createAiState());

  const collectedRef = useRef<Set<string>>(new Set());
  const reachedRef = useRef<Record<Hero, boolean>>({
    fireboy: false,
    watergirl: false,
  });

  const [collected, setCollected] = useState<string[]>([]);
  const [reached, setReached] = useState<Record<Hero, boolean>>({
    fireboy: false,
    watergirl: false,
  });

  const [complete, setComplete] = useState(false);
  const [sparkles, setSparkles] = useState<
    { id: string; x: number; y: number; color: string }[]
  >([]);

  const sparkleFrames = useRef<Record<string, number>>({});
  const completionRef = useRef(false);

  useEffect(() => {
    selectedRef.current = hero;
  }, [hero]);

  useEffect(() => {
    if (!started || complete) return;

    const keys = pressed.current;

    const preventKeys = new Set([
      "arrowleft",
      "arrowright",
      "arrowup",
      " ",
      "w",
      "a",
      "d",
    ]);

    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (
        event.repeat &&
        (key === " " || key === "arrowup" || key === "w")
      ) {
        return;
      }

      if (preventKeys.has(key)) {
        event.preventDefault();
      }

      if (
        (key === " " || key === "arrowup" || key === "w") &&
        !keys.has(key)
      ) {
        jumpRequested.current = true;
      }

      keys.add(key);
    };

    const up = (event: KeyboardEvent) =>
      keys.delete(event.key.toLowerCase());

    const clear = () => {
      keys.clear();
      jumpRequested.current = false;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);

    let raf = 0;
    let last = 0;
    let accumulator = 0;

    const tick = (now: number) => {
      if (!last) last = now;

      accumulator += Math.min(48, now - last);
      last = now;

      let didStep = false;

      while (accumulator >= 1000 / 60) {
        const selected = selectedRef.current;
        const other: Hero =
          selected === "fireboy" ? "watergirl" : "fireboy";

        const before = characters.current;

        const keysLeft =
          keys.has("arrowleft") || keys.has("a");
        const keysRight =
          keys.has("arrowright") || keys.has("d");

        const userNext = reachedRef.current[selected]
          ? before[selected]
          : advancePlayer(
              before[selected],
              selected,
              keysLeft,
              keysRight,
              jumpRequested.current
            );

        jumpRequested.current = false;

        const ctrl = companionControls(
          before[other],
          other,
          ai.current[other]
        );

        const partnerNext = reachedRef.current[other]
          ? before[other]
          : advancePlayer(
              before[other],
              other,
              ctrl.left,
              ctrl.right,
              ctrl.jump
            );

        const next: Characters = {
          ...before,
          [selected]: userNext,
          [other]: partnerNext,
        };

        characters.current = next;

        // Collect gems when the matching character reaches them.
        const found: typeof GEMS = [];

        for (const gem of GEMS) {
          if (collectedRef.current.has(gem.id)) continue;

          const pos = next[gem.owner];

          if (
            Math.abs(pos.x - gem.x) < 23 &&
            Math.abs(pos.y - 18 - gem.y) < 33
          ) {
            collectedRef.current.add(gem.id);
            sparkleFrames.current[gem.id] = 27;
            found.push(gem);
          }
        }

        if (found.length) {
          setCollected(Array.from(collectedRef.current));
        }

        for (const gem of GEMS) {
          if (sparkleFrames.current[gem.id] > 0) {
            sparkleFrames.current[gem.id]--;
          }
        }

        if (
          found.length ||
          Object.values(sparkleFrames.current).some(
            (value) => value > 0
          )
        ) {
          setSparkles(
            GEMS.filter(
              (gem) => sparkleFrames.current[gem.id] > 0
            ).map((gem) => ({
              id: gem.id,
              x: gem.x,
              y: gem.y,
              color:
                gem.color === "red" ? "#ffac8b" : "#9cdfff",
            }))
          );
        } else if (
          Object.keys(sparkleFrames.current).length > 0
        ) {
          sparkleFrames.current = {};
          setSparkles([]);
        }

        const newlyReached: Record<Hero, boolean> = {
          ...reachedRef.current,
        };

        if (atDoor(next.fireboy, "fireboy")) {
          newlyReached.fireboy = true;
        }

        if (atDoor(next.watergirl, "watergirl")) {
          newlyReached.watergirl = true;
        }

        if (
          newlyReached.fireboy !== reachedRef.current.fireboy ||
          newlyReached.watergirl !== reachedRef.current.watergirl
        ) {
          reachedRef.current = newlyReached;
          setReached({ ...newlyReached });
        }

        if (
          newlyReached.fireboy &&
          newlyReached.watergirl &&
          !completionRef.current
        ) {
          completionRef.current = true;
          setComplete(true);
        }

        accumulator -= 1000 / 60;
        didStep = true;
      }

      if (didStep) {
        setPositions({ ...characters.current });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [started, complete]);

  const restart = () => {
    const fresh = copySpawn();

    characters.current = fresh;
    setPositions({ ...fresh });

    pressed.current.clear();
    jumpRequested.current = false;

    collectedRef.current = new Set();
    reachedRef.current = {
      fireboy: false,
      watergirl: false,
    };
    completionRef.current = false;
    sparkleFrames.current = {};
    ai.current = createAiState();

    setCollected([]);
    setReached({
      fireboy: false,
      watergirl: false,
    });
    setComplete(false);
    setSparkles([]);
    setStarted(true);
  };

  return (
    <main
      className="min-h-screen bg-[#171a08] text-[#e9e0bf]"
      style={{ fontFamily: "Georgia, serif" }}
    >
      <div className="mx-auto max-w-[1240px] px-3 py-4 sm:px-7 sm:py-7">
        <header className="mb-4 flex items-center justify-between gap-4 text-xs uppercase tracking-[.18em] text-[#afba9c]">
          <a href="/" className="hover:text-[#f2dca3]">
            ← Portfolio
          </a>
          <span>Chapter I · The Forest Temple</span>
          <span className="hidden sm:inline">
            Esha&apos;s Adventure
          </span>
        </header>

        <div className="relative overflow-hidden border-[7px] border-[#3a3b12] bg-[#232605] shadow-[0_0_0_2px_#111,0_18px_50px_#000c]">
          <svg
            viewBox="0 0 1000 560"
            width="100%"
            role="img"
            aria-label="Forest Temple scene with stone platforms, dark leafy vines, hazard puddles, small red and blue gems, and Fireboy and Watergirl"
            style={{ display: "block" }}
          >
            <defs>
              <style>{`
                @keyframes forestGemPulse {
                  0%, 28%, 62%, 100% {
                    transform: scale(1);
                    opacity: .88;
                  }
                  40% {
                    transform: scale(1.22);
                    opacity: 1;
                  }
                  50% {
                    transform: scale(1.06);
                    opacity: 1;
                  }
                }

                .forest-gem-pulse {
                  transform-box: fill-box;
                  transform-origin: center;
                  animation: forestGemPulse 1.8s ease-in-out infinite;
                }

                @media (prefers-reduced-motion: reduce) {
                  .forest-gem-pulse {
                    animation: none;
                  }
                }
              `}</style>

              <pattern
                id="tilePattern"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <rect
                  width="32"
                  height="32"
                  fill="#323303"
                />
                <path
                  d="M0 0H32 M0 16H32 M16 0V16 M0 16V32 M32 16V32"
                  stroke="#292800"
                  strokeWidth="1.5"
                />
                <path
                  d="M.5 .5H31.5V31.5H.5Z"
                  stroke="#000000"
                  strokeOpacity="0.18"
                  strokeWidth="1"
                  fill="none"
                />
              </pattern>

              <linearGradient
                id="bgFade"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop stopColor="#232805" />
                <stop offset="0.45" stopColor="#1c2206" />
                <stop offset="1" stopColor="#121603" />
              </linearGradient>

              <linearGradient
                id="stone"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop stopColor="#858345" />
                <stop offset="0.08" stopColor="#737136" />
                <stop offset="0.65" stopColor="#66642f" />
                <stop offset="1" stopColor="#565424" />
              </linearGradient>

              <linearGradient
                id="water"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop stopColor="#8ee7ff" />
                <stop offset="1" stopColor="#2563eb" />
              </linearGradient>

              <linearGradient
                id="goo"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop stopColor="#538d27" />
                <stop offset="0.45" stopColor="#2e6f20" />
                <stop offset="1" stopColor="#174b1c" />
              </linearGradient>

              <linearGradient
                id="lava"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop stopColor="#b83c25" />
                <stop offset="0.45" stopColor="#94201c" />
                <stop offset="1" stopColor="#590e17" />
              </linearGradient>
            </defs>

            <rect
              width="1000"
              height="560"
              fill="url(#bgFade)"
            />
            <rect
              width="1000"
              height="560"
              fill="url(#tilePattern)"
              opacity="0.75"
            />

            <path
              d="M0 96 L80 72 145 106 214 68 292 108 365 78 441 119 525 79 613 118 694 74 778 112 857 70 940 111 1000 92 V0 H0 Z"
              fill="#1b2105"
            />

            <path
              d="M0 232 L96 214 196 236 305 212 420 240 528 216 640 238 748 214 860 236 1000 220V560H0Z"
              fill="#202606"
              opacity="0.58"
            />

            {[
              55, 132, 198, 304, 414,
              556, 664, 788, 900, 968,
            ].map((x, i) => (
              <LeafVine
                key={x}
                x={x}
                sway={(i % 3) - 1}
              />
            ))}

            {platforms.map((p, i) => (
              <g key={i}>
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  height={p.h}
                  fill="url(#stone)"
                  stroke="#4c4a1d"
                  strokeWidth="3"
                />

                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  height="6"
                  fill="#8b8948"
                />

                <path
                  d={`M${p.x + 8} ${
                    p.y + 2
                  } q12 -6 24 0 m30 0 q12 -7 24 0 m35 0 q10 -6 20 0`}
                  stroke="#3f6d33"
                  strokeWidth="5"
                  fill="none"
                  opacity="0.9"
                />

                <path
                  d={`M${p.x + 20} ${p.y + 11}v${
                    p.h - 12
                  } M${p.x + Math.round(p.w / 2)} ${
                    p.y + 11
                  }v${p.h - 12} M${p.x + p.w - 24} ${
                    p.y + 11
                  }v${p.h - 12}`}
                  stroke="#4e4c23"
                  strokeWidth="2.4"
                  opacity="0.65"
                />

                <PlatformVines
                  x={p.x}
                  y={p.y}
                  w={p.w}
                  h={p.h}
                  index={i}
                />
              </g>
            ))}

            <rect
              x="245"
              y="508"
              width="100"
              height="52"
              fill="url(#water)"
            />
            <path
              d="M245 512 q16 -9 32 0 t32 0 t32 0"
              fill="none"
              stroke="#e0f7ff"
              strokeWidth="4"
            />

            <rect
              x="450"
              y="518"
              width="110"
              height="42"
              fill="url(#goo)"
            />
            <path
              d="M450 522 q12 -8 24 0 t24 0 t24 0 t24 0"
              fill="none"
              stroke="#78a94b"
              strokeWidth="4"
            />

            <rect
              x="670"
              y="511"
              width="110"
              height="49"
              fill="url(#lava)"
            />
            <path
              d="M670 515 q16 -10 31 0 t31 0 t31 0"
              fill="none"
              stroke="#d96642"
              strokeWidth="4"
            />

            {GEMS.filter(
              (gem) => !collected.includes(gem.id)
            ).map((gem) => (
              <Gem
                key={gem.id}
                x={gem.x}
                y={gem.y}
                color={gem.color}
              />
            ))}

            {sparkles.map((gem) => (
              <g
                key={gem.id}
                transform={`translate(${gem.x} ${gem.y})`}
                pointerEvents="none"
              >
                {[0, 60, 120, 180, 240, 300].map(
                  (angle, i) => (
                    <path
                      key={angle}
                      d="M0 -10 L0 -17"
                      stroke={gem.color}
                      strokeWidth="2"
                      strokeLinecap="round"
                      transform={`rotate(${angle})`}
                      opacity={0.8 - i * 0.05}
                    />
                  )
                )}
              </g>
            ))}

            <SmallSwitch />
            <ExitDoors reached={reached} />

            <Character
              kind="fireboy"
              x={positions.fireboy.x}
              y={positions.fireboy.y}
              selected={hero === "fireboy"}
            />

            <Character
              kind="watergirl"
              x={positions.watergirl.x}
              y={positions.watergirl.y}
              selected={hero === "watergirl"}
            />

            <path
              d="M0 0H1000V560H0Z"
              stroke="#151515"
              strokeWidth="28"
              fill="none"
            />

            <path
              d="M12 12H988V548H12Z"
              stroke="#304d38"
              strokeWidth="3"
              fill="none"
              opacity="0.7"
            />

            <rect
              x="25"
              y="20"
              width="310"
              height="49"
              fill="#0b2115dd"
              stroke="#304d38"
              strokeWidth="2"
            />

            <text
              x="44"
              y="42"
              fill="#cfd7c2"
              fontSize="12"
              letterSpacing="3"
            >
              ESHA&apos;S ADVENTURE
            </text>

            <text
              x="44"
              y="59"
              fill="#8b9e73"
              fontSize="11"
              letterSpacing="1.4"
            >
              01 / THE FOREST TEMPLE
            </text>
          </svg>

          {complete && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#08160ddc] px-4">
              <div
                role="status"
                className="w-full max-w-md border-2 border-[#a6aa6c] bg-[#182617] px-6 py-7 text-center shadow-2xl"
              >
                <p className="text-xs uppercase tracking-[.3em] text-[#c7cb8b]">
                  Chapter I complete
                </p>

                <h2 className="mt-2 text-2xl font-bold text-[#f0e9bc]">
                  Together, through the forest!
                </h2>

                <p className="mt-3 text-sm text-[#c8d6bd]">
                  Both characters reached their doors.
                  You collected {collected.length} of{" "}
                  {GEMS.length} diamonds.
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <a
                    href="/play/ice"
                    className="border-2 border-[#b9d9ea] bg-[#245570] px-4 py-2 text-sm font-bold text-white"
                  >
                    Visit Ice Temple →
                  </a>

                  <button
                    type="button"
                    onClick={restart}
                    className="border-2 border-[#a6aa6c] px-4 py-2 text-sm text-[#e9dfb5]"
                  >
                    Play again ↻
                  </button>
                </div>
              </div>
            </div>
          )}

          {!started && (
            <div
              role="status"
              className="absolute bottom-3 left-1/2 w-[90%] -translate-x-1/2 border border-[#506044] bg-[#0b2115ed] px-4 py-3 text-center text-sm text-[#e9dfb5]"
            >
              Select a character and choose Enter Temple
              to play.
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-4 border-x-2 border-b-2 border-[#3a3b12] bg-[#232605] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs uppercase tracking-[.26em] text-[#8b9e73]">
              Choose your character
            </p>

            <p className="mt-1 text-sm text-[#d3d8be]">
              Your partner finds a route to their own exit.
              Gems: {collected.length}/{GEMS.length}
              {" · "}
              Doors:{" "}
              {Number(reached.fireboy) +
                Number(reached.watergirl)}
              /2
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={hero === "fireboy"}
              onClick={() => setHero("fireboy")}
              className={`border-2 px-4 py-2 text-sm transition ${
                hero === "fireboy"
                  ? "border-[#ef5a3b] bg-[#47211d] text-[#ffe5c8]"
                  : "border-[#506044] bg-[#183021] text-[#c8d4bb] hover:border-[#ef5a3b]"
              }`}
            >
              ♨ Fireboy
            </button>

            <button
              type="button"
              aria-pressed={hero === "watergirl"}
              onClick={() => setHero("watergirl")}
              className={`border-2 px-4 py-2 text-sm transition ${
                hero === "watergirl"
                  ? "border-[#4aaef2] bg-[#17384d] text-[#e0faff]"
                  : "border-[#506044] bg-[#183021] text-[#c8d4bb] hover:border-[#4aaef2]"
              }`}
            >
              ◆ Watergirl
            </button>

            <button
              type="button"
              onClick={restart}
              className="border-2 border-[#8b9e73] bg-[#6a7657] px-5 py-2 text-sm font-bold text-[#101b13] hover:bg-[#91a178]"
            >
              {started
                ? "Restart Level ↻"
                : "Enter Temple →"}
            </button>
          </div>
        </div>

        <p className="mt-3 text-center text-xs tracking-wide text-[#849784]">
          {started
            ? "Move: A/D or ←/→ · Jump: W, ↑ or Space · Switch characters using the buttons · Match each gem and door to its character · Diamonds are optional"
            : "Choose Fireboy or Watergirl, then Enter Temple. Your companion plays independently."}
        </p>
      </div>
    </main>
  );
}
