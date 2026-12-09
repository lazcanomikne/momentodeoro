"use client";

import { useEffect, useState } from "react";

export function useCountdown(deadline: string | undefined, serverNow?: string, onZero?: () => void) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const skew = serverNow ? new Date(serverNow).getTime() - Date.now() : 0;
    const end = new Date(deadline).getTime();
    let fired = false;
    const tick = () => {
      const ms = end - (Date.now() + skew);
      setLeft(Math.max(0, ms));
      if (ms <= 0 && !fired) {
        fired = true;
        onZero?.();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadline, serverNow, onZero]);
  return left;
}

export function Countdown({ ms }: { ms: number | null }) {
  if (ms == null) return null;
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts = [
    ...(d > 0 ? [{ v: d, l: d === 1 ? "día" : "días" }] : []),
    { v: h, l: "hrs" },
    { v: m, l: "min" },
    { v: sec, l: "seg" },
  ];
  return (
    <div className="flex justify-center gap-2">
      {parts.map((p) => (
        <div key={p.l} className="min-w-14 rounded-2xl bg-black/30 px-2 py-1.5 text-center ring-1 ring-white/10">
          <div className="font-western text-2xl text-gold tabular-nums">{String(p.v).padStart(2, "0")}</div>
          <div className="text-[10px] uppercase tracking-widest text-muted">{p.l}</div>
        </div>
      ))}
    </div>
  );
}
