"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Header, Star, Title } from "@/components/Brand";
import { Lightbox } from "@/components/Lightbox";
import { api } from "@/lib/client";

type Criterion = { key: string; name: string; short: string; max: number };
type Photo = { id: number; folio: string; url: string; thumbUrl: string; score: number[] | null };
type Data =
  | { judge: null; judges: { id: string; name: string }[] }
  | { judge: { id: string; name: string }; criteria: Criterion[]; photos: Photo[] };

export default function JuradoPage() {
  const [data, setData] = useState<Data | null>(null);
  const [current, setCurrent] = useState<number | null>(null);

  const load = useCallback(async () => {
    setData(await api<Data>("/api/jurado"));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const logout = async () => {
    await api("/api/jurado", { method: "DELETE" });
    setCurrent(null);
    load();
  };

  return (
    <main className="pb-16">
      <Header
        right={
          data?.judge ? (
            <button className="text-sm text-muted hover:text-ink" onClick={logout}>
              Salir
            </button>
          ) : (
            <Link href="/" className="text-sm text-muted hover:text-ink">
              Inicio
            </Link>
          )
        }
      />
      <div className="mx-auto max-w-5xl px-4">
        {!data && <p className="mt-10 text-center text-muted">Cargando…</p>}
        {data && !data.judge && <JudgeLogin judges={data.judges} onDone={load} />}
        {data?.judge && current == null && (
          <Gallery data={data} onOpen={setCurrent} reload={load} />
        )}
        {data?.judge && current != null && (
          <Evaluate
            key={current}
            criteria={data.criteria}
            photos={data.photos}
            index={current}
            onNav={setCurrent}
            onSaved={load}
          />
        )}
      </div>
    </main>
  );
}

function JudgeLogin({ judges, onDone }: { judges: { id: string; name: string }[]; onDone: () => void }) {
  const [judge, setJudge] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md">
      <div className="mt-6">
        <Title />
      </div>
      <section className="card mt-8 p-6">
        <h2 className="text-xl font-bold">Portal del jurado</h2>
        <p className="mt-1 text-sm text-muted">Selecciona tu nombre y escribe tu código de acceso.</p>
        <div className="mt-4 grid gap-2">
          {judges.map((j) => (
            <button
              key={j.id}
              onClick={() => setJudge(j.id)}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition ${
                judge === j.id ? "bg-gold/20 ring-gold" : "bg-black/20 ring-white/15 hover:bg-white/5"
              }`}
            >
              <Star className="h-6 w-6" color={judge === j.id ? "var(--gold)" : "rgba(255,255,255,.3)"} />
              <span className="font-semibold">{j.name}</span>
            </button>
          ))}
        </div>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr(null);
            try {
              await api("/api/jurado", { method: "POST", json: { judge, code } });
              onDone();
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            className="input text-center tracking-widest"
            type="password"
            placeholder="Código de acceso"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="current-password"
          />
          {err && <p className="text-sm text-red-200">{err}</p>}
          <button className="btn btn-gold w-full" disabled={!judge || !code || busy}>
            {busy ? "Entrando…" : "Entrar a evaluar"}
          </button>
        </form>
      </section>
    </div>
  );
}

function Gallery({
  data,
  onOpen,
  reload,
}: {
  data: Extract<Data, { judge: object }>;
  onOpen: (i: number) => void;
  reload: () => void;
}) {
  const done = data.photos.filter((p) => p.score).length;
  const total = data.photos.length;
  const nextPending = data.photos.findIndex((p) => !p.score);
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Juez</p>
          <h2 className="text-2xl font-bold">{data.judge.name}</h2>
        </div>
        {total > 0 && (
          <button className="btn btn-gold" onClick={() => onOpen(nextPending >= 0 ? nextPending : 0)}>
            {nextPending >= 0 ? (done ? "Continuar evaluando" : "Comenzar a evaluar") : "Revisar mis calificaciones"}
          </button>
        )}
      </div>

      <div className="card mt-4 p-4">
        <div className="flex justify-between text-sm">
          <span>
            Avance: <b className="text-gold">{done}</b> de {total} finalistas
          </span>
          <span className="text-muted">{total ? Math.round((done / total) * 100) : 0}%</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-light transition-all"
            style={{ width: `${total ? (done / total) * 100 : 0}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-muted">
          🔒 Evaluación anónima: solo ves el folio de cada foto y tus propias calificaciones.
        </p>
      </div>

      {total === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <p className="text-lg font-semibold">Aún no hay fotografías finalistas.</p>
          <p className="mt-1 text-sm text-muted">La administración las publicará al cerrar la recepción.</p>
          <button className="btn btn-ghost mt-4" onClick={reload}>
            Actualizar
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.photos.map((p, i) => {
            const t = p.score?.reduce((a, b) => a + b, 0);
            return (
              <button key={p.id} onClick={() => onOpen(i)} className="card group overflow-hidden text-left">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumbUrl} alt={p.folio} className="aspect-square w-full object-cover transition group-hover:scale-[1.03]" />
                  {p.score && (
                    <span className="absolute right-2 top-2 rounded-full bg-nopal px-2 py-0.5 text-xs font-bold">
                      ✓ {t}/100
                    </span>
                  )}
                </div>
                <div className="p-2 text-sm font-semibold">{p.folio}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Evaluate({
  criteria,
  photos,
  index,
  onNav,
  onSaved,
}: {
  criteria: Criterion[];
  photos: Photo[];
  index: number;
  onNav: (i: number | null) => void;
  onSaved: () => Promise<void>;
}) {
  const photo = photos[index];
  const [vals, setVals] = useState<(number | null)[]>(photo.score ?? criteria.map(() => null));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const total = useMemo(() => vals.reduce<number>((a, b) => a + (b ?? 0), 0), [vals]);
  const complete = vals.every((v) => v != null);

  const save = async (goNext: boolean) => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/jurado/calificar", { method: "POST", json: { photoId: photo.id, score: vals } });
      await onSaved();
      if (goNext) {
        const next = photos.findIndex((p, i) => i > index && !p.score);
        const any = next >= 0 ? next : photos.findIndex((p, i) => i !== index && !p.score);
        onNav(any >= 0 ? any : null);
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <button className="btn btn-ghost px-3 py-2 text-sm" onClick={() => onNav(null)}>
            ← Todas
          </button>
          <span className="text-sm text-muted">
            {index + 1} / {photos.length}
          </span>
        </div>
        <button className="block w-full" onClick={() => setZoom(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={photo.folio} className="max-h-[62dvh] w-full rounded-3xl bg-black/30 object-contain" />
        </button>
        <div className="mt-2 flex items-center justify-between">
          <span className="chip text-base text-gold">Folio {photo.folio}</span>
          <div className="flex gap-2">
            <button className="btn btn-ghost px-3 py-2" disabled={index === 0} onClick={() => onNav(index - 1)}>
              ‹
            </button>
            <button
              className="btn btn-ghost px-3 py-2"
              disabled={index === photos.length - 1}
              onClick={() => onNav(index + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-lg font-bold">Calificación</h3>
        <div className="mt-4 space-y-5">
          {criteria.map((c, i) => {
            const v = vals[i];
            return (
              <div key={c.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold leading-tight">{c.name}</span>
                  <span className="font-western text-xl text-gold tabular-nums">
                    {v ?? "–"}
                    <span className="font-sans text-xs text-muted">/{c.max}</span>
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    className="btn btn-ghost h-9 w-9 p-0"
                    onClick={() => setVals((s) => s.map((x, k) => (k === i ? Math.max(0, (x ?? 0) - 1) : x)))}
                  >
                    −
                  </button>
                  <input
                    type="range"
                    className="score"
                    min={0}
                    max={c.max}
                    value={v ?? 0}
                    style={{ "--pct": `${((v ?? 0) / c.max) * 100}%` } as React.CSSProperties}
                    onChange={(e) => setVals((s) => s.map((x, k) => (k === i ? Number(e.target.value) : x)))}
                  />
                  <button
                    className="btn btn-ghost h-9 w-9 p-0"
                    onClick={() => setVals((s) => s.map((x, k) => (k === i ? Math.min(c.max, (x ?? 0) + 1) : x)))}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
          <span className="font-semibold">Total</span>
          <span className="font-western text-3xl gold-text">
            {total}
            <span className="font-sans text-sm text-muted"> / 100</span>
          </span>
        </div>
        {!complete && <p className="mt-2 text-xs text-muted">Califica los 4 criterios para guardar.</p>}
        {err && <p className="mt-2 text-sm text-red-200">{err}</p>}
        <div className="mt-4 grid gap-2">
          <button className="btn btn-gold" disabled={!complete || busy} onClick={() => save(true)}>
            {busy ? "Guardando…" : "Guardar y siguiente"}
          </button>
          <button className="btn btn-ghost" disabled={!complete || busy} onClick={() => save(false)}>
            Guardar
          </button>
        </div>
      </div>
      <Lightbox src={zoom ? photo.url : null} caption={`Folio ${photo.folio}`} onClose={() => setZoom(false)} />
    </div>
  );
}
