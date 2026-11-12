// The frontispiece: an American-type 4-4-0 with a short train on a stone
// viaduct, drawn in the manner of a wood engraving from a railroad guide of
// the 1870s. It is an original drawing; a period print can replace it when
// one is to hand.

const INK = '#241c14';

function Wheel({ x, y, r, spokes = 10 }: { x: number; y: number; r: number; spokes?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#efe4cc" stroke={INK} strokeWidth={2.4} />
      <circle cx={x} cy={y} r={r - 3.5} fill="none" stroke={INK} strokeWidth={0.8} />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i * Math.PI * 2) / spokes;
        return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * (r - 3.5)} y2={y + Math.sin(a) * (r - 3.5)} stroke={INK} strokeWidth={1.1} />;
      })}
      <circle cx={x} cy={y} r={r * 0.2} fill={INK} />
    </g>
  );
}

function Car({ x, windows }: { x: number; windows: number }) {
  return (
    <g>
      <rect x={x} y={196} width={150} height={40} fill="#d9c9a6" stroke={INK} strokeWidth={2} />
      <path d={`M${x - 4},196 q79,-16 158,0`} fill="#bfae8a" stroke={INK} strokeWidth={2} />
      <rect x={x + 22} y={184} width={106} height={8} fill="#cdbc98" stroke={INK} strokeWidth={1.4} />
      {Array.from({ length: windows }, (_, i) => <rect key={i} x={x + 12 + i * ((150 - 24) / windows)} y={204} width={(150 - 24) / windows - 5} height={14} fill="#f6efdd" stroke={INK} strokeWidth={1.1} />)}
      <line x1={x} y1={226} x2={x + 150} y2={226} stroke={INK} strokeWidth={0.8} />
      <Wheel x={x + 22} y={246} r={9} spokes={8} />
      <Wheel x={x + 44} y={246} r={9} spokes={8} />
      <Wheel x={x + 106} y={246} r={9} spokes={8} />
      <Wheel x={x + 128} y={246} r={9} spokes={8} />
      <line x1={x + 150} y1={232} x2={x + 162} y2={232} stroke={INK} strokeWidth={2.2} />
    </g>
  );
}

export function TitleArt() {
  const hatch = Array.from({ length: 34 }, (_, i) => i);
  return (
    <svg className="title-art" viewBox="0 0 900 380" role="img" aria-label="An engraving of a locomotive and train crossing a stone viaduct">
      <defs>
        <pattern id="ta-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="0.6" opacity="0.55" />
        </pattern>
        <pattern id="ta-stone" width="26" height="12" patternUnits="userSpaceOnUse">
          <path d="M0,0 H26 M0,6 H26 M0,12 H26 M8,0 V6 M21,6 V12" stroke={INK} strokeWidth="0.55" fill="none" opacity="0.6" />
        </pattern>
        <linearGradient id="ta-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7dcc0" />
          <stop offset="1" stopColor="#f6efdd" />
        </linearGradient>
      </defs>
      <rect width="900" height="380" fill="url(#ta-sky)" />
      {/* Sky ruled like an engraver's plate. */}
      {hatch.map((i) => <line key={i} x1={0} y1={8 + i * 5.2} x2={900} y2={8 + i * 5.2} stroke={INK} strokeWidth={0.35} opacity={0.28 - i * 0.006} />)}
      <circle cx={742} cy={78} r={30} fill="#f6efdd" stroke={INK} strokeWidth={0.8} opacity={0.9} />
      {/* Far hills. */}
      <path d="M0,214 C80,150 150,188 230,160 C310,132 360,178 450,150 C540,122 600,170 690,146 C770,126 840,168 900,150 V300 H0 Z" fill="#e2d5b6" stroke={INK} strokeWidth={0.9} />
      <path d="M0,214 C80,150 150,188 230,160 C310,132 360,178 450,150 C540,122 600,170 690,146 C770,126 840,168 900,150 V300 H0 Z" fill="url(#ta-hatch)" opacity={0.35} />
      <path d="M0,246 C120,204 210,236 330,214 C470,190 560,232 700,206 C790,190 850,214 900,204 V320 H0 Z" fill="#d6c7a2" stroke={INK} strokeWidth={0.9} />
      {/* Smoke, trailing back over the cars. */}
      <g fill="#f3ecd9" stroke={INK} strokeWidth={1.1}>
        <path d="M668,126 c-10,-26 -44,-34 -62,-16 c-26,-22 -66,-8 -70,20 c-34,-12 -68,8 -66,34 c-36,-4 -58,18 -52,38 c30,8 60,-2 76,-16 c26,14 62,6 76,-14 c30,10 62,-2 70,-24 c20,2 34,-8 28,-22 z" />
        <path d="M410,150 c-30,-14 -64,0 -66,22 c-32,-8 -60,8 -58,28 c-30,0 -46,14 -40,28 c26,4 50,-2 62,-14 c26,10 56,2 66,-16 c22,4 40,-6 42,-22 z" opacity={0.85} />
      </g>
      <path d="M668,126 c-10,-26 -44,-34 -62,-16 c-26,-22 -66,-8 -70,20 c-34,-12 -68,8 -66,34 c-36,-4 -58,18 -52,38 c30,8 60,-2 76,-16 c26,14 62,6 76,-14 c30,10 62,-2 70,-24 c20,2 34,-8 28,-22 z" fill="url(#ta-hatch)" opacity={0.25} />
      {/* The viaduct. */}
      <rect x={0} y={256} width={900} height={14} fill="#cdbd97" stroke={INK} strokeWidth={1.6} />
      <path d="M0,270 H900 V380 H0 Z" fill="#d9caa6" />
      <path d="M0,270 H900 V380 H0 Z" fill="url(#ta-stone)" />
      {[70, 250, 430, 610, 790].map((x) => (
        <g key={x}>
          <path d={`M${x - 62},380 V330 a62,58 0 0 1 124,0 V380 Z`} fill="#f1e8d2" stroke={INK} strokeWidth={1.6} />
          <path d={`M${x - 62},380 V330 a62,58 0 0 1 124,0 V380 Z`} fill="url(#ta-hatch)" opacity={0.5} />
          <path d={`M${x - 70},332 a70,66 0 0 1 140,0`} fill="none" stroke={INK} strokeWidth={0.9} />
        </g>
      ))}
      <line x1={0} y1={270} x2={900} y2={270} stroke={INK} strokeWidth={1.2} />
      {/* The rails. */}
      <line x1={0} y1={255.5} x2={900} y2={255.5} stroke={INK} strokeWidth={2.6} />
      {/* The train. */}
      <Car x={56} windows={7} />
      <Car x={218} windows={7} />
      {/* Tender. */}
      <g>
        <rect x={384} y={200} width={104} height={36} fill="#3a2e22" stroke={INK} strokeWidth={2} />
        <path d="M388,200 q48,-14 96,0" fill="#241c14" />
        <rect x={392} y={208} width={88} height={20} fill="none" stroke="#d9c9a6" strokeWidth={1} />
        <Wheel x={404} y={246} r={9} spokes={8} />
        <Wheel x={426} y={246} r={9} spokes={8} />
        <Wheel x={448} y={246} r={9} spokes={8} />
        <Wheel x={470} y={246} r={9} spokes={8} />
        <line x1={488} y1={232} x2={500} y2={232} stroke={INK} strokeWidth={2.4} />
      </g>
      {/* The engine. */}
      <g>
        {/* Cab. */}
        <rect x={500} y={170} width={62} height={62} fill="#7a2e1c" stroke={INK} strokeWidth={2.2} />
        <path d="M494,170 q37,-14 74,0 z" fill="#3a2e22" stroke={INK} strokeWidth={2} />
        <rect x={510} y={180} width={18} height={24} fill="#f6efdd" stroke={INK} strokeWidth={1.3} />
        <rect x={534} y={180} width={18} height={24} fill="#f6efdd" stroke={INK} strokeWidth={1.3} />
        {/* Boiler. */}
        <rect x={562} y={186} width={150} height={38} rx={6} fill="#2f3b34" stroke={INK} strokeWidth={2.2} />
        {[592, 626, 660, 694].map((x) => <line key={x} x1={x} y1={186} x2={x} y2={224} stroke="#c9a24a" strokeWidth={2.2} />)}
        <rect x={708} y={182} width={22} height={46} rx={4} fill="#241c14" stroke={INK} strokeWidth={2} />
        {/* Domes and bell. */}
        <path d="M580,186 v-12 a12,10 0 0 1 24,0 v12 z" fill="#c9a24a" stroke={INK} strokeWidth={1.6} />
        <path d="M640,186 v-10 a10,9 0 0 1 20,0 v10 z" fill="#c9a24a" stroke={INK} strokeWidth={1.6} />
        <path d="M614,186 v-6 h-3 v-3 h14 v3 h-3 v6 z M612,170 q6,-10 12,0 z" fill="#c9a24a" stroke={INK} strokeWidth={1.3} />
        {/* Balloon stack. */}
        <path d="M690,184 v-22 l-12,-26 h44 l-12,26 v22 z" fill="#241c14" stroke={INK} strokeWidth={2} />
        <rect x={676} y={130} width={48} height={7} fill="#3a2e22" stroke={INK} strokeWidth={1.6} />
        {/* Headlamp. */}
        <rect x={724} y={160} width={22} height={22} fill="#3a2e22" stroke={INK} strokeWidth={1.8} />
        <circle cx={739} cy={171} r={6} fill="#f6e7a8" stroke={INK} strokeWidth={1} />
        <path d="M748,164 l44,-10 M748,171 l48,0 M748,178 l44,10" stroke={INK} strokeWidth={0.6} opacity={0.5} />
        {/* Running board and frame. */}
        <rect x={500} y={226} width={236} height={6} fill="#7a2e1c" stroke={INK} strokeWidth={1.6} />
        {/* Cylinder and rods. */}
        <rect x={700} y={228} width={34} height={16} fill="#2f3b34" stroke={INK} strokeWidth={1.8} />
        <line x1={540} y1={238} x2={704} y2={238} stroke={INK} strokeWidth={3} />
        <line x1={540} y1={238} x2={600} y2={238} stroke="#c9a24a" strokeWidth={1.4} />
        {/* Drivers and truck. */}
        <Wheel x={540} y={234} r={22} spokes={14} />
        <Wheel x={600} y={234} r={22} spokes={14} />
        <Wheel x={672} y={245} r={10.5} spokes={8} />
        <Wheel x={708} y={245} r={10.5} spokes={8} />
        {/* Cowcatcher. */}
        <path d="M736,226 l42,29 h-44 z" fill="#7a2e1c" stroke={INK} strokeWidth={1.8} />
        {[744, 752, 760, 768].map((x) => <line key={x} x1={736} y1={228} x2={x} y2={255} stroke={INK} strokeWidth={0.9} />)}
      </g>
      {/* A plate border. */}
      <rect x={4} y={4} width={892} height={372} fill="none" stroke={INK} strokeWidth={2} />
      <rect x={9} y={9} width={882} height={362} fill="none" stroke={INK} strokeWidth={0.6} />
    </svg>
  );
}
