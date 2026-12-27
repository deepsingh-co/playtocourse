import { cn } from "@/lib/utils";

function Pine({ x, y, s = 1, fill = "#2F4A3A" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <rect x="-3.5" y="-6" width="7" height="14" rx="1.5" fill="#3A2E22" />
      <polygon points="0,-92 -24,-48 24,-48" />
      <polygon points="0,-70 -30,-22 30,-22" />
      <polygon points="0,-46 -36,4 36,4" />
    </g>
  );
}

function Flower({ x, y, color = "#F6D7C3", center = "#E9A84C", s = 1 }: { x: number; y: number; color?: string; center?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1="0" y1="0" x2="0" y2="22" stroke="#3E5A22" strokeWidth="2.4" strokeLinecap="round" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse key={deg} cx="0" cy="-7" rx="4.2" ry="7" fill={color} transform={`rotate(${deg})`} />
      ))}
      <circle r="4" fill={center} />
    </g>
  );
}

/**
 * Original landscape illustration for the PlayToCourse hero:
 * sunrise over layered lavender mountains, a blue lake, pine silhouettes
 * and a wildflower meadow — a visual escape into somewhere calmer.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 620"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Illustration of a sunrise over lavender mountains, a blue lake, pine trees and a wildflower meadow"
      className={cn("h-full w-full", className)}
    >
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3E3CC" />
          <stop offset="0.5" stopColor="#FAF0DF" />
          <stop offset="1" stopColor="#F8E6D4" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE4AE" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#F9CF92" stopOpacity="0.38" />
          <stop offset="1" stopColor="#F9CF92" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE0A6" />
          <stop offset="1" stopColor="#F0B26A" />
        </linearGradient>
        <linearGradient id="hero-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D3C5E6" />
          <stop offset="1" stopColor="#AF9CCA" />
        </linearGradient>
        <linearGradient id="hero-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A08EC2" />
          <stop offset="1" stopColor="#7B679F" />
        </linearGradient>
        <linearGradient id="hero-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7E8E86" />
          <stop offset="1" stopColor="#546B68" />
        </linearGradient>
        <linearGradient id="hero-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7E97D8" />
          <stop offset="0.55" stopColor="#4E6DBB" />
          <stop offset="1" stopColor="#38549B" />
        </linearGradient>
        <linearGradient id="hero-meadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C6D57C" />
          <stop offset="1" stopColor="#90A94F" />
        </linearGradient>
        <linearGradient id="hero-fore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#69853A" />
          <stop offset="1" stopColor="#405A1F" />
        </linearGradient>
        <linearGradient id="hero-sunpath" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8D69C" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F8D69C" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="1200" height="620" fill="url(#hero-sky)" />

      {/* Clouds */}
      <g fill="#FFF9EE" opacity="0.82">
        <g transform="translate(160 118)">
          <ellipse cx="0" cy="0" rx="66" ry="20" />
          <ellipse cx="38" cy="-14" rx="46" ry="22" />
          <ellipse cx="-34" cy="-8" rx="38" ry="17" />
        </g>
        <g transform="translate(1010 96) scale(0.9)">
          <ellipse cx="0" cy="0" rx="72" ry="20" />
          <ellipse cx="-34" cy="-14" rx="46" ry="22" />
          <ellipse cx="36" cy="-8" rx="40" ry="17" />
        </g>
        <g transform="translate(520 72) scale(0.62)" opacity="0.7">
          <ellipse cx="0" cy="0" rx="64" ry="18" />
          <ellipse cx="30" cy="-12" rx="42" ry="20" />
        </g>
      </g>

      {/* Sun */}
      <circle cx="770" cy="196" r="228" fill="url(#hero-glow)" />
      <circle cx="770" cy="196" r="84" fill="url(#hero-sun)" />

      {/* Birds */}
      <g fill="none" stroke="#5A4634" strokeWidth="2.6" strokeLinecap="round" opacity="0.75">
        <path d="M420 168 q10 -9 20 0 q10 -9 20 0" />
        <path d="M478 142 q7 -6 14 0 q7 -6 14 0" />
        <path d="M930 170 q8 -7 16 0 q8 -7 16 0" />
        <path d="M982 138 q6 -5 12 0 q6 -5 12 0" />
      </g>

      {/* Far mountains */}
      <path
        d="M0 372 L96 318 L170 342 L268 244 L332 292 L420 214 L512 300 L590 262 L668 318 L760 286 L860 326 L960 258 L1044 310 L1120 280 L1200 330 L1200 620 L0 620 Z"
        fill="url(#hero-far)"
        opacity="0.9"
      />
      {/* Snow caps on far peaks */}
      <g fill="#FBF6FF" opacity="0.78">
        <polygon points="420,214 446,238 432,246 420,236 408,244 396,236" />
        <polygon points="268,244 290,262 278,268 268,258 258,266 248,260" />
        <polygon points="960,258 982,278 970,284 960,274 950,282 940,276" />
      </g>

      {/* Mid mountains */}
      <path
        d="M0 430 L90 384 L190 418 L300 336 L392 396 L470 352 L560 408 L660 364 L760 404 L880 350 L980 400 L1080 362 L1200 406 L1200 620 L0 620 Z"
        fill="url(#hero-mid)"
        opacity="0.92"
      />
      <path
        d="M300 336 L332 362 L314 372 L300 358 L286 370 L270 360 Z"
        fill="#F3ECFA"
        opacity="0.62"
      />

      {/* Near ridge behind the lake */}
      <path
        d="M0 468 C 80 440, 170 432, 250 448 C 330 464, 400 482, 470 492 L 470 560 L 0 560 Z"
        fill="url(#hero-near)"
      />
      <path
        d="M1200 468 C 1120 440, 1030 432, 950 448 C 870 464, 800 482, 730 492 L 730 560 L 1200 560 Z"
        fill="url(#hero-near)"
      />

      {/* Lake */}
      <path
        d="M0 486 C 180 478, 360 494, 520 486 C 700 476, 880 492, 1200 474 L1200 620 L0 620 Z"
        fill="url(#hero-lake)"
      />
      {/* Sun path on water */}
      <path d="M740 490 L800 490 L860 620 L680 620 Z" fill="url(#hero-sunpath)" />
      {/* Ripples */}
      <g stroke="#FFFFFF" strokeLinecap="round" opacity="0.28">
        <line x1="90" y1="520" x2="190" y2="520" strokeWidth="2.5" />
        <line x1="150" y1="540" x2="290" y2="540" strokeWidth="2" />
        <line x1="60" y1="562" x2="150" y2="562" strokeWidth="2" />
        <line x1="470" y1="508" x2="560" y2="508" strokeWidth="2.4" />
        <line x1="500" y1="532" x2="640" y2="532" strokeWidth="2" />
        <line x1="860" y1="514" x2="980" y2="514" strokeWidth="2.4" />
        <line x1="930" y1="540" x2="1060" y2="540" strokeWidth="2" />
        <line x1="900" y1="566" x2="1000" y2="566" strokeWidth="2" />
        <line x1="700" y1="548" x2="790" y2="548" strokeWidth="2.2" opacity="0.8" />
        <line x1="716" y1="576" x2="820" y2="576" strokeWidth="2.2" opacity="0.8" />
      </g>

      {/* Tiny boat */}
      <g transform="translate(340 538)">
        <path d="M-26 0 Q0 14 26 0 L20 10 Q0 18 -20 10 Z" fill="#3A2E22" />
        <line x1="0" y1="0" x2="0" y2="-28" stroke="#3A2E22" strokeWidth="2.4" />
        <path d="M2 -28 L22 -4 L2 -4 Z" fill="#FBF3E4" />
        <path d="M-2 -22 L-16 -4 L-2 -4 Z" fill="#F3D9C2" />
      </g>

      {/* Pine forests on both shores */}
      <Pine x={60} y={486} s={1.25} fill="#2C4637" />
      <Pine x={112} y={474} s={0.95} fill="#3A5744" />
      <Pine x={158} y={470} s={1.1} fill="#2C4637" />
      <Pine x={214} y={484} s={0.82} fill="#40604B" />
      <Pine x={258} y={494} s={0.68} fill="#2C4637" />
      <Pine x={1084} y={478} s={1.2} fill="#2C4637" />
      <Pine x={1136} y={486} s={0.95} fill="#3A5744" />
      <Pine x={1026} y={478} s={0.86} fill="#2C4637" />
      <Pine x={974} y={490} s={0.7} fill="#40604B" />
      <Pine x={1172} y={500} s={0.78} fill="#2C4637" />

      {/* Meadow */}
      <path
        d="M0 566 C 190 536, 380 552, 560 592 C 760 626, 980 588, 1200 556 L1200 620 L0 620 Z"
        fill="url(#hero-meadow)"
      />
      <path
        d="M0 600 C 150 572, 330 584, 500 620 L0 620 Z"
        fill="url(#hero-fore)"
      />
      <path
        d="M1200 590 C 1050 574, 900 590, 760 620 L1200 620 Z"
        fill="url(#hero-fore)"
      />

      {/* Grass strokes */}
      <g stroke="#4E6A26" strokeWidth="2.4" strokeLinecap="round" opacity="0.65">
        <path d="M70 604 q4 -14 10 -20" fill="none" />
        <path d="M82 606 q-2 -12 -8 -18" fill="none" />
        <path d="M330 600 q4 -14 12 -20" fill="none" />
        <path d="M344 602 q-2 -12 -8 -18" fill="none" />
        <path d="M1040 600 q4 -14 10 -20" fill="none" />
        <path d="M1054 602 q-2 -12 -8 -18" fill="none" />
        <path d="M900 608 q3 -12 9 -17" fill="none" />
      </g>

      {/* Wildflowers */}
      <Flower x={130} y={584} color="#F8D9C6" s={1.15} />
      <Flower x={176} y={596} color="#FBEFD9" center="#E9A84C" s={0.9} />
      <Flower x={236} y={582} color="#F3B7A0" center="#8E4B2B" s={1} />
      <Flower x={288} y={596} color="#FBE7A9" center="#D98B2B" s={0.85} />
      <Flower x={420} y={594} color="#F8D9C6" s={1.05} />
      <Flower x={468} y={604} color="#FBE7A9" s={0.8} />
      <Flower x={636} y={602} color="#F3B7A0" center="#8E4B2B" s={0.95} />
      <Flower x={840} y={598} color="#FBE7A9" center="#D98B2B" s={1} />
      <Flower x={888} y={588} color="#F8D9C6" s={0.85} />
      <Flower x={950} y={600} color="#FBEFD9" s={1.05} />
      <Flower x={1112} y={584} color="#F3B7A0" center="#8E4B2B" s={1} />
      <Flower x={1150} y={598} color="#FBE7A9" s={0.85} />

      {/* Foreground texture */}
      <g fill="#2F4518" opacity="0.35">
        <ellipse cx="200" cy="616" rx="120" ry="10" />
        <ellipse cx="1020" cy="614" rx="150" ry="10" />
      </g>
    </svg>
  );
}
