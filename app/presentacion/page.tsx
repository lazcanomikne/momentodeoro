"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { InovatechLogo, PapelPicado, Star } from "@/components/Brand";
import { api } from "@/lib/client";
import { MAX_TOTAL, PRIZES, money } from "@/lib/config";
import type { AdminData } from "@/lib/types";

type Winner = AdminData["results"]["winners"][number];
type Step =
  | { k: "cover" }
  | { k: "finalists" }
  | { k: "drum" }
  | { k: "tease"; place: number }
  | { k: "reveal"; place: number }
  | { k: "podium" }
  | { k: "thanks" };

const STEPS: Step[] = [
  { k: "cover" },
  { k: "finalists" },
  { k: "drum" },
  { k: "tease", place: 3 },
  { k: "reveal", place: 3 },
  { k: "tease", place: 2 },
  { k: "reveal", place: 2 },
  { k: "tease", place: 1 },
  { k: "reveal", place: 1 },
  { k: "podium" },
  { k: "thanks" },
];

export default function PresentacionPage() {
  const [data, setData] = useState<AdminData | { admin: false } | null>(null);
  const [i, setI] = useState(0);

  const load = useCallback(async () => setData(await api("/api/admin")), []);
  useEffect(() => {
    load();
  }, [load]);

  const next = useCallback(() => setI((x) => Math.min(STEPS.length - 1, x + 1)), []);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        prev();
      } else if (e.key.toLowerCase() === "f") fullscreen();
      else if (e.key.toLowerCase() === "r") load();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [next, prev, load]);

  // Precargar imágenes grandes de finalistas y ganadores
  useEffect(() => {
    if (!data?.admin) return;
    data.results.winners.forEach((w) => {
      const im = new Image();
      im.src = w.url;
    });
  }, [data]);

  if (!data) return <Center>Cargando…</Center>;
  if (!data.admin)
    return (
      <Center>
        <p>Inicia sesión en administración para abrir la presentación.</p>
        <Link href="/admin" className="btn btn-gold mt-4">
          Ir a administración
        </Link>
      </Center>
    );

  const r = data.results;
  const finalists = r.ranking;
  const winner = (place: number) => r.winners.find((w) => w.place === place);
  const step = STEPS[i];
  const pts = !r.manualPodium; // con podio fijado por el jurado no se muestran puntos
  const warnings = [
    r.pendingScores > 0 && !r.podium.every((x) => x != null) && `Faltan ${r.pendingScores} calificaciones`,
    r.ties.some((t) => !t.resolved) && "Hay empates sin resolver",
  ].filter(Boolean);

  return (
    <div
      className="fixed inset-0 select-none overflow-hidden bg-night"
      onClick={(e) => (e.clientX > window.innerWidth / 3 ? next() : prev())}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
        <PapelPicado count={18} className="!h-24 sm:!h-28" />
      </div>
      <Glow />

      <div key={i} className="relative z-10 flex h-full w-full items-center justify-center px-8 pb-10 pt-28">
        {step.k === "cover" && (
          <div className="rise text-center">
            <InovatechLogo className="mx-auto h-12 w-auto opacity-90" />
            <div className="mt-6 text-lg uppercase tracking-[0.5em] text-muted">Concurso de fotografía</div>
            <h1 className="mt-4 font-western text-7xl gold-text sm:text-9xl">Momento de Oro</h1>
            <div className="mt-6 flex items-center justify-center gap-3 text-2xl uppercase tracking-[0.3em] text-ink/90">
              <Star className="h-7 w-7" /> Posada Norteña 2026 <Star className="h-7 w-7" />
            </div>
            <div className="mt-10 text-xl text-muted">Premiación · 18:50 h</div>
          </div>
        )}

        {step.k === "finalists" && (
          <div className="flex h-full w-full flex-col">
            <h2 className="rise text-center font-western text-5xl gold-text">Nuestras finalistas</h2>
            <p className="rise mt-2 text-center text-xl text-muted">{finalists.length} fotografías llegaron a la final</p>
            <Mosaic photos={finalists} />
          </div>
        )}

        {step.k === "drum" && (
          <div className="text-center">
            <Star className="mx-auto h-28 w-28 animate-spin [animation-duration:6s]" />
            <h2 className="rise mt-8 font-western text-6xl gold-text sm:text-8xl">Y los ganadores son…</h2>
            <p className="mt-6 text-xl text-muted">Calificadas por 3 jueces · hasta {MAX_TOTAL} puntos por fotografía</p>
          </div>
        )}

        {step.k === "tease" && <Tease place={step.place} />}

        {step.k === "reveal" && <Reveal w={winner(step.place)} place={step.place} pts={pts} />}

        {step.k === "podium" && <Podium winners={r.winners} pts={pts} />}

        {step.k === "thanks" && (
          <div className="rise text-center">
            <h2 className="font-western text-7xl gold-text sm:text-8xl">¡Felicidades!</h2>
            <p className="mt-6 text-2xl text-ink/90">Gracias a todos por compartir sus momentos de oro.</p>
            <p className="mt-2 text-xl text-muted">¡Feliz Navidad y próspero 2027! 🎄</p>
            <InovatechLogo className="mx-auto mt-10 h-12 w-auto opacity-90" />
          </div>
        )}
      </div>

      {step.k === "reveal" && step.place === 1 && <Confetti />}

      <div
        className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-xs text-muted opacity-30 transition hover:opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="px-2" onClick={prev}>
          ‹
        </button>
        <span>
          {i + 1}/{STEPS.length}
        </span>
        <button className="px-2" onClick={next}>
          ›
        </button>
        <button className="px-2" onClick={fullscreen}>
          ⛶ Pantalla completa (F)
        </button>
        <button className="px-2" onClick={load}>
          ↻ Actualizar (R)
        </button>
      </div>
      {i === 0 && warnings.length > 0 && (
        <div className="absolute right-3 top-28 z-30 rounded-xl bg-chile/80 px-3 py-2 text-xs">⚠ {warnings.join(" · ")}</div>
      )}
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center text-center text-lg text-muted">{children}</div>;
}

function Glow() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
    </div>
  );
}

function Mosaic({ photos }: { photos: AdminData["results"]["ranking"] }) {
  // Orden mezclado (determinista) para no revelar el ranking
  const shuffled = useMemo(
    () => [...photos].sort((a, b) => ((a.id * 7919) % 101) - ((b.id * 7919) % 101)),
    [photos],
  );
  const cols = Math.ceil(Math.sqrt(shuffled.length * 1.6));
  return (
    <div
      className="mt-6 grid min-h-0 flex-1 gap-3"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 1fr))` }}
    >
      {shuffled.map((p, k) => (
        <div key={p.id} className="rise relative min-h-0 overflow-hidden rounded-2xl ring-1 ring-white/15" style={{ animationDelay: `${k * 0.05}s` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.thumbUrl} alt={p.folio} className="h-full w-full object-cover" />
          <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 text-xs">{p.folio}</span>
        </div>
      ))}
    </div>
  );
}

function Tease({ place }: { place: number }) {
  const prize = PRIZES[place - 1];
  return (
    <div className="text-center">
      <div className="rise font-western text-[22vmin] leading-none gold-text">{place}º</div>
      <div className="rise mt-2 text-4xl uppercase tracking-[0.3em]" style={{ animationDelay: ".15s" }}>
        {prize.label}
      </div>
      <div className="rise mt-4 font-western text-5xl text-gold" style={{ animationDelay: ".3s" }}>
        {money(prize.amount)}
      </div>
    </div>
  );
}

function Reveal({ w, place, pts }: { w?: Winner; place: number; pts: boolean }) {
  const prize = PRIZES[place - 1];
  if (!w) return <div className="text-3xl text-muted">Sin ganador para el {place}º lugar todavía.</div>;
  return (
    <div className="grid h-full w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div className="rise relative flex h-full min-h-0 items-center justify-center">
        <div className="absolute inset-4 rounded-[2rem] bg-gold/30 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={w.url} alt={w.folio} className="relative max-h-full max-w-full rounded-3xl object-contain shadow-2xl ring-4 ring-gold" />
      </div>
      <div className="text-center lg:text-left">
        <div className="rise flex items-center justify-center gap-3 text-2xl uppercase tracking-[0.3em] text-muted lg:justify-start">
          <Star className="h-8 w-8" /> {prize.label}
        </div>
        <div className="rise mt-4 text-5xl font-bold leading-tight sm:text-6xl" style={{ animationDelay: ".4s" }}>
          {w.participantName}
        </div>
        <div className="rise mt-3 text-xl text-muted" style={{ animationDelay: ".6s" }}>
          {w.tipo === "empleado" ? "Colaborador Inovatech" : "Invitado"} · Folio {w.folio}
        </div>
        <div className="rise mt-8 flex items-baseline justify-center gap-6 lg:justify-start" style={{ animationDelay: ".8s" }}>
          {pts && (
            <div>
              <div className="font-western text-6xl gold-text">{w.total}</div>
              <div className="text-sm uppercase tracking-widest text-muted">de {MAX_TOTAL} pts</div>
            </div>
          )}
          <div>
            <div className="font-western text-6xl text-gold">{money(prize.amount)}</div>
            <div className="text-sm uppercase tracking-widest text-muted">premio</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Podium({ winners, pts }: { winners: Winner[]; pts: boolean }) {
  const order = [2, 1, 3];
  const heights: Record<number, string> = { 1: "h-[13vh]", 2: "h-[9vh]", 3: "h-[6vh]" };
  return (
    <div className="flex h-full w-full max-w-6xl flex-col">
      <h2 className="rise text-center font-western text-5xl gold-text">Momentos de Oro 2026</h2>
      <div className="mt-6 grid min-h-0 flex-1 grid-cols-3 items-end gap-6">
        {order.map((place, k) => {
          const w = winners.find((x) => x.place === place);
          return (
            <div key={place} className="rise flex min-h-0 flex-col items-center" style={{ animationDelay: `${k * 0.2}s` }}>
              {w && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.url} alt={w.folio} className={`w-full rounded-2xl object-cover ring-2 ${place === 1 ? "h-[36vh] ring-gold" : "h-[26vh] ring-white/30"}`} />
                  <div className="mt-3 text-center text-xl font-bold">{w.participantName}</div>
                  <div className="text-sm text-muted">
                    {pts && `${w.total} pts · `}
                    {money(PRIZES[place - 1].amount)}
                  </div>
                </>
              )}
              <div
                className={`mt-3 flex w-full items-center justify-center rounded-t-2xl ${heights[place]} ${
                  place === 1 ? "bg-gradient-to-b from-gold-light via-gold to-gold-deep text-night" : "bg-white/10"
                }`}
              >
                <span className="font-western text-[5vh]">{place}º</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Confetti() {
  const colors = ["#f2c14e", "#ffe7a3", "#0096d6", "#c2477f", "#12b5be", "#6a3fa0", "#d9443a", "#2f9e6e"];
  const pieces = useMemo(
    () =>
      Array.from({ length: 120 }, (_, k) => {
        const r = (n: number) => ((Math.sin(k * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
        return {
          left: r(1) * 100,
          delay: r(2) * 3,
          dur: 3 + r(3) * 4,
          size: 6 + r(4) * 10,
          color: colors[k % colors.length],
          rot: r(5) * 360,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <style>{`@keyframes fall{0%{transform:translateY(-10vh) rotate(0)}100%{transform:translateY(110vh) rotate(720deg)}}`}</style>
      {pieces.map((p, k) => (
        <span
          key={k}
          style={{
            position: "absolute",
            top: 0,
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.5,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animation: `fall ${p.dur}s linear ${p.delay}s infinite`,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
}
