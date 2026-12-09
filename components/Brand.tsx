import Image from "next/image";

const FLAG_COLORS = ["#0096d6", "#c2477f", "#f2c14e", "#12b5be", "#6a3fa0", "#d9443a", "#2f9e6e"];

/** Tira de papel picado con los colores de Inovatech + dorado y colores de posada. */
export function PapelPicado({ count = 14, className = "" }: { count?: number; className?: string }) {
  const w = 64;
  const h = 70;
  return (
    <svg
      viewBox={`0 0 ${count * w} ${h + 8}`}
      preserveAspectRatio="xMidYMin slice"
      className={`w-full h-14 sm:h-20 ${className}`}
      aria-hidden
    >
      <defs>
        <mask id="pp-cut" maskContentUnits="userSpaceOnUse">
          <rect x="0" y="0" width={w} height={h} fill="white" />
          <circle cx={w / 2} cy="24" r="7" fill="black" />
          <path d={`M${w / 2} 36 l6 8 l-6 8 l-6 -8 z`} fill="black" />
          <circle cx="14" cy="16" r="3" fill="black" />
          <circle cx={w - 14} cy="16" r="3" fill="black" />
          <circle cx="14" cy="40" r="3" fill="black" />
          <circle cx={w - 14} cy="40" r="3" fill="black" />
          <path d={`M8 28 h6 M${w - 14} 28 h6`} stroke="black" strokeWidth="2" />
        </mask>
      </defs>
      <path d={`M0 4 Q ${(count * w) / 2} 14 ${count * w} 4`} stroke="rgba(255,248,234,.55)" strokeWidth="1.5" fill="none" />
      {Array.from({ length: count }).map((_, i) => {
        const sag = Math.sin((i / (count - 1)) * Math.PI) * 6;
        const zig = Array.from({ length: 6 })
          .map((__, k) => `L ${w - 4 - (k * (w - 8)) / 6 - (w - 8) / 12} ${h - 2} L ${w - 4 - ((k + 1) * (w - 8)) / 6} ${h - 8}`)
          .join(" ");
        return (
          <g key={i} transform={`translate(${i * w + 2} ${4 + sag})`}>
            <g className="sway" style={{ animationDelay: `${(i % 5) * 0.35}s`, transformBox: "fill-box" }}>
              <path
                d={`M4 0 L ${w - 4} 0 L ${w - 4} ${h - 8} ${zig} Z`}
                fill={FLAG_COLORS[i % FLAG_COLORS.length]}
                mask="url(#pp-cut)"
                opacity="0.92"
              />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** Estrella de piñata (posada) */
export function Star({ className = "", color = "var(--gold)" }: { className?: string; color?: string }) {
  const pts = Array.from({ length: 14 })
    .map((_, i) => {
      const r = i % 2 === 0 ? 50 : 22;
      const a = (Math.PI * 2 * i) / 14 - Math.PI / 2;
      return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <polygon points={pts} fill={color} />
      <circle cx="50" cy="50" r="14" fill="rgba(0,0,0,.18)" />
      <circle cx="50" cy="50" r="9" fill="var(--gold-light)" />
    </svg>
  );
}

export function InovatechLogo({ className = "h-7 w-auto" }: { className?: string }) {
  return (
    <Image src="/inovatech-blanco.png" alt="Inovatech" width={843} height={276} priority className={className} />
  );
}

export function Title({ size = "lg" }: { size?: "sm" | "lg" | "xl" }) {
  const cls =
    size === "xl"
      ? "text-6xl sm:text-8xl"
      : size === "lg"
        ? "text-4xl sm:text-5xl"
        : "text-2xl sm:text-3xl";
  return (
    <div className="text-center leading-none">
      <h1 className={`font-western gold-text ${cls}`}>Momento de Oro</h1>
      <div className="mt-2 flex items-center justify-center gap-2 text-xs sm:text-sm uppercase tracking-[0.3em] text-muted">
        <Star className="h-4 w-4" /> Posada Norteña 2026 <Star className="h-4 w-4" />
      </div>
    </div>
  );
}

export function Header({ right }: { right?: React.ReactNode }) {
  return (
    <header className="relative">
      <PapelPicado />
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-1">
        <InovatechLogo className="h-6 sm:h-7 w-auto opacity-90" />
        <div>{right}</div>
      </div>
    </header>
  );
}
