"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Header, Star, Title } from "@/components/Brand";
import { Countdown, useCountdown } from "@/components/Countdown";
import { Lightbox } from "@/components/Lightbox";
import { api, fmtDate } from "@/lib/client";
import { CRITERIA, JUDGES, MAX_TOTAL, PRIZES, money } from "@/lib/config";
import type { AdminData, AdminPhoto } from "@/lib/types";

type Tab = "resumen" | "fotos" | "participantes" | "jurado" | "resultados";
const TABS: { id: Tab; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "fotos", label: "Fotos y finalistas" },
  { id: "participantes", label: "Participantes" },
  { id: "jurado", label: "Jurado" },
  { id: "resultados", label: "Resultados" },
];

export default function AdminPage() {
  const [data, setData] = useState<AdminData | { admin: false } | null>(null);
  const [tab, setTab] = useState<Tab>("resumen");
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<AdminData | { admin: false }>("/api/admin"));
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!data?.admin) return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [data?.admin, load]);

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        await api("/api/admin/accion", { method: "POST", json: body });
        await load();
      } catch (e) {
        alert((e as Error).message);
      }
    },
    [load],
  );

  return (
    <main className="pb-16">
      <Header
        right={
          data?.admin ? (
            <button
              className="text-sm text-muted hover:text-ink"
              onClick={async () => {
                await api("/api/admin", { method: "DELETE" });
                load();
              }}
            >
              Salir
            </button>
          ) : (
            <Link href="/" className="text-sm text-muted hover:text-ink">
              Inicio
            </Link>
          )
        }
      />
      <div className="mx-auto max-w-6xl px-4">
        {!data && !err && <p className="mt-10 text-center text-muted">Cargando…</p>}
        {err && <p className="mt-6 rounded-xl bg-chile/25 p-3 text-center text-sm">{err}</p>}
        {data && !data.admin && <AdminLogin onDone={load} />}
        {data?.admin && (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-muted">Administración</p>
                <h1 className="font-western text-3xl gold-text">Momento de Oro 2026</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/cartel" target="_blank" className="btn btn-ghost px-4 py-2 text-sm">
                  Cartel QR
                </Link>
                <Link href="/presentacion" target="_blank" className="btn btn-gold px-4 py-2 text-sm">
                  ▶ Presentación
                </Link>
              </div>
            </div>
            <nav className="mt-5 flex gap-1 overflow-x-auto rounded-full bg-black/25 p-1 ring-1 ring-white/10">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                    tab === t.id ? "bg-gold text-night" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                  {t.id === "resultados" && data.results.ties.some((x) => !x.resolved) && " ⚠️"}
                </button>
              ))}
            </nav>
            <div className="mt-6">
              {tab === "resumen" && <Resumen d={data} act={act} />}
              {tab === "fotos" && <Fotos d={data} act={act} />}
              {tab === "participantes" && <Participantes d={data} act={act} />}
              {tab === "jurado" && <Jurado d={data} act={act} />}
              {tab === "resultados" && <Resultados d={data} act={act} />}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

type Act = (body: Record<string, unknown>) => Promise<void>;

function AdminLogin({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="mx-auto max-w-sm">
      <div className="mt-6">
        <Title size="sm" />
      </div>
      <form
        className="card mt-8 space-y-3 p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("/api/admin", { method: "POST", json: { password: pw } });
            onDone();
          } catch (e) {
            setErr((e as Error).message);
          }
        }}
      >
        <h2 className="text-lg font-bold">Administración</h2>
        <input
          className="input"
          type="password"
          placeholder="Contraseña"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          autoComplete="current-password"
        />
        {err && <p className="text-sm text-red-200">{err}</p>}
        <button className="btn btn-gold w-full" disabled={!pw}>
          Entrar
        </button>
      </form>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-widest text-muted">{label}</div>
      <div className="mt-1 font-western text-3xl text-gold">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}

/** Convierte un ISO a valor de <input type=datetime-local> en hora de Monterrey (UTC-6). */
function toLocalInput(iso: string) {
  const d = new Date(new Date(iso).getTime() - 6 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

function Resumen({ d, act }: { d: AdminData; act: Act }) {
  const left = useCountdown(d.deadline, d.now);
  const [qr, setQr] = useState<string>("");
  const [dl, setDl] = useState(toLocalInput(d.deadline));
  const url = typeof window !== "undefined" ? window.location.origin : "";
  useEffect(() => {
    if (url) QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#130d2e", light: "#ffffff" } }).then(setQr);
  }, [url]);
  const finalists = d.photos.filter((p) => p.finalist).length;
  const totalScores = finalists * JUDGES.length;
  const doneScores = d.judges.reduce((a, j) => a + j.scored, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Participantes" value={d.participants.length} sub={`${d.participants.filter((p) => p.tipo === "empleado").length} colaboradores`} />
          <Stat label="Fotografías" value={d.photos.length} />
          <Stat label="Finalistas" value={finalists} />
          <Stat
            label="Evaluación"
            value={`${totalScores ? Math.round((doneScores / totalScores) * 100) : 0}%`}
            sub={`${doneScores}/${totalScores} calificaciones`}
          />
        </div>
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold">Recepción de fotografías</h3>
              <p className="text-sm text-muted capitalize">Cierre: {fmtDate(d.deadline)} h</p>
            </div>
            <span className={`chip ${d.open && left ? "bg-nopal/30 text-green-100" : "bg-chile/30 text-red-100"}`}>
              {d.open && left ? "● Abierta" : "● Cerrada"}
            </span>
          </div>
          {d.open && left ? (
            <div className="mt-4">
              <Countdown ms={left} />
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <label className="text-sm">
              <span className="mb-1 block text-muted">Cambiar hora de cierre (hora Monterrey)</span>
              <input type="datetime-local" className="input py-2" value={dl} onChange={(e) => setDl(e.target.value)} />
            </label>
            <button className="btn btn-ghost px-4 py-2 text-sm" onClick={() => act({ action: "deadline", value: `${dl}:00-06:00` })}>
              Guardar
            </button>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold">Pasos del día</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Comparte el QR o el cartel para que suban sus fotos (hasta 3 por persona).</li>
            <li>A las 17:00 h se cierra automáticamente la recepción.</li>
            <li>En <b className="text-ink">Fotos y finalistas</b> marca con ★ las finalistas.</li>
            <li>Los jueces entran a <b className="text-ink">/jurado</b> con su código y califican.</li>
            <li>Revisa <b className="text-ink">Resultados</b> (empates y premio único por persona).</li>
            <li>18:50 h: abre la <b className="text-ink">Presentación</b> a pantalla completa.</li>
          </ol>
        </div>
      </div>
      <div className="card flex flex-col items-center p-5 text-center">
        <h3 className="font-bold">QR para participantes</h3>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="QR" className="mt-3 w-full max-w-64 rounded-2xl bg-white p-2" />}
        <p className="mt-2 break-all text-xs text-muted">{url}</p>
        <a href={qr} download="momento-de-oro-qr.png" className="btn btn-ghost mt-3 px-4 py-2 text-sm">
          Descargar QR
        </a>
      </div>
    </div>
  );
}

function Fotos({ d, act }: { d: AdminData; act: Act }) {
  const [filter, setFilter] = useState<"todas" | "finalistas" | "no">("todas");
  const [view, setView] = useState<AdminPhoto | null>(null);
  const names = useMemo(() => new Map(d.participants.map((p) => [p.id, p.name])), [d.participants]);
  const list = d.photos.filter((p) => (filter === "todas" ? true : filter === "finalistas" ? p.finalist : !p.finalist));
  const finalists = d.photos.filter((p) => p.finalist).length;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-black/25 p-1 ring-1 ring-white/10">
          {(
            [
              ["todas", `Todas (${d.photos.length})`],
              ["finalistas", `★ Finalistas (${finalists})`],
              ["no", "Sin seleccionar"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`rounded-full px-3 py-1.5 text-sm ${filter === v ? "bg-white/15 font-semibold" : "text-muted"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            className="btn btn-ghost px-3 py-2 text-sm"
            onClick={() => confirm("¿Marcar TODAS las fotos como finalistas?") && act({ action: "allFinalists", value: true })}
          >
            Todas finalistas
          </button>
          <button
            className="btn btn-ghost px-3 py-2 text-sm"
            onClick={() => confirm("¿Quitar a todas de finalistas?") && act({ action: "allFinalists", value: false })}
          >
            Quitar todas
          </button>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        Toca ★ para marcar o quitar una finalista. Solo las finalistas aparecen al jurado (sin el nombre del autor).
      </p>
      {list.length === 0 ? (
        <p className="card mt-4 p-8 text-center text-muted">No hay fotos en esta vista.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((p) => (
            <div key={p.id} className={`card overflow-hidden ${p.finalist ? "ring-2 ring-gold" : ""}`}>
              <button className="relative block w-full" onClick={() => setView(p)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbUrl} alt={p.folio} className="aspect-square w-full object-cover" />
              </button>
              <div className="flex items-start justify-between gap-1 p-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold">{p.folio}</div>
                  <div className="truncate text-xs text-muted">{names.get(p.participantId)}</div>
                </div>
                <button
                  title={p.finalist ? "Quitar de finalistas" : "Marcar finalista"}
                  onClick={() => act({ action: "finalist", id: p.id, value: !p.finalist })}
                  className={`text-2xl leading-none ${p.finalist ? "text-gold" : "text-white/25 hover:text-gold/70"}`}
                >
                  ★
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Lightbox
        src={view?.url ?? null}
        caption={
          view && (
            <div className="space-y-2">
              <div>
                <b>{view.folio}</b> · {names.get(view.participantId)}
              </div>
              <button
                className="btn btn-danger px-3 py-1.5 text-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`¿Eliminar definitivamente la foto ${view.folio}?`)) {
                    act({ action: "deletePhoto", id: view.id });
                    setView(null);
                  }
                }}
              >
                Eliminar foto
              </button>
            </div>
          )
        }
        onClose={() => setView(null)}
      />
    </div>
  );
}

function Participantes({ d, act }: { d: AdminData; act: Act }) {
  const photos = useMemo(() => new Map(d.photos.map((p) => [p.id, p])), [d.photos]);
  const [view, setView] = useState<AdminPhoto | null>(null);
  const [q, setQ] = useState("");
  const list = d.participants.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <input className="input max-w-sm" placeholder="Buscar participante…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-4 space-y-3">
        {list.map((p) => (
          <div key={p.id} className="card flex flex-wrap items-center gap-4 p-3">
            <div className="min-w-48 flex-1">
              <div className="font-bold">{p.name}</div>
              <div className="text-xs text-muted">
                {p.tipo === "empleado" ? "Colaborador Inovatech" : "Invitado"} · {p.photos.length} foto(s)
              </div>
            </div>
            <div className="flex gap-2">
              {p.photos.map((id) => {
                const ph = photos.get(id)!;
                return (
                  <button key={id} onClick={() => setView(ph)} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.thumbUrl} alt={ph.folio} className="h-16 w-16 rounded-xl object-cover" />
                    <span className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[10px]">
                      {ph.finalist && "★ "}
                      {ph.folio}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <button
                className="btn btn-ghost px-3 py-1.5 text-xs"
                onClick={() => {
                  const pin = prompt(`Nuevo PIN de 4 dígitos para ${p.name}:`);
                  if (pin) act({ action: "resetPin", id: p.id, pin });
                }}
              >
                Cambiar PIN
              </button>
              <button
                className="btn btn-ghost px-3 py-1.5 text-xs text-red-200"
                onClick={() =>
                  confirm(`¿Eliminar a ${p.name} y todas sus fotos?`) && act({ action: "deleteParticipant", id: p.id })
                }
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="card p-8 text-center text-muted">Aún no hay participantes.</p>}
      </div>
      <Lightbox src={view?.url ?? null} caption={view?.folio} onClose={() => setView(null)} />
    </div>
  );
}

function Jurado({ d, act }: { d: AdminData; act: Act }) {
  const finalists = d.photos.filter((p) => p.finalist);
  const scored = new Map(d.results.ranking.map((r) => [r.id, new Set(r.scores.map((s) => s.judge))]));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {d.judges.map((j) => {
          const pct = j.total ? (j.scored / j.total) * 100 : 0;
          return (
            <div key={j.id} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold">{j.name}</span>
                {j.total > 0 && j.scored === j.total && <span className="chip bg-nopal/40">✓ Terminó</span>}
              </div>
              <div className="mt-2 text-sm text-muted">
                {j.scored} de {j.total} calificadas
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="font-bold">Bloquear calificaciones</div>
          <div className="text-sm text-muted">Al bloquear, los jueces ya no pueden modificar sus calificaciones.</div>
        </div>
        <button
          className={`btn px-4 py-2 text-sm ${d.judgingLocked ? "btn-gold" : "btn-ghost"}`}
          onClick={() => act({ action: "lockJudging", value: !d.judgingLocked })}
        >
          {d.judgingLocked ? "🔒 Bloqueado (desbloquear)" : "Bloquear ahora"}
        </button>
      </div>
      {finalists.length > 0 && (
        <div className="card overflow-x-auto p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2">Folio</th>
                {JUDGES.map((j) => (
                  <th key={j.id} className="py-2 text-center">
                    {j.name.split(" ")[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {finalists.map((p) => (
                <tr key={p.id} className="border-t border-white/10">
                  <td className="py-2 font-semibold">{p.folio}</td>
                  {JUDGES.map((j) => (
                    <td key={j.id} className="py-2 text-center">
                      {scored.get(p.id)?.has(j.id) ? <span className="text-green-300">✓</span> : <span className="text-white/25">·</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Resultados({ d, act }: { d: AdminData; act: Act }) {
  const r = d.results;
  const [open, setOpen] = useState<number | null>(null);
  const [view, setView] = useState<string | null>(null);
  const byId = useMemo(() => new Map(r.ranking.map((x) => [x.id, x])), [r.ranking]);

  const exportCsv = () => {
    const head = ["Posicion", "Folio", "Autor", "Tipo", ...JUDGES.flatMap((j) => [...CRITERIA.map((c) => `${j.name} - ${c.short}`), `${j.name} - Total`]), "Total", "Lugar", "Premio", "Nota"];
    const rows = r.ranking.map((x) => [
      x.rank,
      x.folio,
      x.participantName,
      x.tipo,
      ...JUDGES.flatMap((j) => {
        const s = x.scores.find((s) => s.judge === j.id);
        return (s ? [...s.c, s.total] : [...CRITERIA.map(() => ""), ""]) as (string | number)[];
      }),
      x.total,
      x.place ?? "",
      x.prize ?? "",
      x.excludedReason ?? "",
    ]);
    const csv = [head, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "momento-de-oro-resultados.csv";
    a.click();
  };

  if (r.finalists === 0)
    return <p className="card p-8 text-center text-muted">Marca fotos finalistas para que el jurado empiece a evaluar.</p>;

  return (
    <div className="space-y-5">
      {r.pendingScores > 0 && (
        <div className="rounded-2xl bg-gold/15 p-4 text-sm ring-1 ring-gold/40">
          ⏳ Faltan <b>{r.pendingScores}</b> calificaciones de los jueces. Los resultados se actualizan solos cada 15 segundos.
        </div>
      )}

      {r.ties.length > 0 && (
        <div className="card space-y-4 p-5 ring-1 ring-chile/50">
          <h3 className="font-bold">⚖️ Empates que afectan premios</h3>
          {r.ties.map((t, i) => (
            <TieEditor key={`${i}-${t.ids.join("-")}`} tie={t} byId={byId} act={act} />
          ))}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {PRIZES.map((p, i) => {
          const w = r.winners.find((x) => x.place === i + 1);
          return (
            <div key={p.place} className={`card overflow-hidden ${i === 0 ? "ring-2 ring-gold" : ""}`}>
              {w ? (
                <button className="block w-full" onClick={() => setView(w.url)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.thumbUrl} alt={w.folio} className="aspect-[4/3] w-full object-cover" />
                </button>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-muted">Pendiente</div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 text-sm uppercase tracking-widest text-muted">
                  <Star className="h-4 w-4" /> {p.label} · {money(p.amount)}
                </div>
                {w && (
                  <>
                    <div className="mt-1 text-lg font-bold">{w.participantName}</div>
                    <div className="text-sm text-muted">
                      {w.folio} · <b className="text-gold">{w.total}</b> / {MAX_TOTAL} pts {!w.complete && "(incompleto)"}
                    </div>
                    {w.manual && <span className="chip mt-2 bg-gold/20 text-gold">✋ Fijado por el jurado</span>}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <PodiumEditor key={r.podium.join("-")} d={d} act={act} />

      <div className="card overflow-x-auto p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold">Ranking general</h3>
          <button className="btn btn-ghost px-3 py-1.5 text-sm" onClick={exportCsv}>
            Descargar CSV
          </button>
        </div>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2">#</th>
              <th className="py-2">Foto</th>
              <th className="py-2">Autor</th>
              {JUDGES.map((j) => (
                <th key={j.id} className="py-2 text-center">
                  {j.name.split(" ")[0]}
                </th>
              ))}
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {r.ranking.map((x) => (
              <Fragment key={x.id}>
                <tr
                  className={`cursor-pointer border-t border-white/10 hover:bg-white/5 ${x.place ? "bg-gold/10" : ""}`}
                  onClick={() => setOpen(open === x.id ? null : x.id)}
                >
                  <td className="py-2 font-bold">{x.rank}</td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={x.thumbUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <span className="font-semibold">{x.folio}</span>
                    </div>
                  </td>
                  <td className="py-2">
                    <div>{x.participantName}</div>
                    {x.place && <span className="chip mt-0.5 bg-gold text-night">🏆 {x.place}º lugar</span>}
                    {x.excludedReason && <div className="text-xs text-orange-200">{x.excludedReason}</div>}
                  </td>
                  {JUDGES.map((j) => {
                    const s = x.scores.find((s) => s.judge === j.id);
                    return (
                      <td key={j.id} className="py-2 text-center tabular-nums">
                        {s ? s.total : <span className="text-white/30">–</span>}
                      </td>
                    );
                  })}
                  <td className="py-2 text-right font-western text-lg text-gold tabular-nums">{x.total}</td>
                </tr>
                {open === x.id && (
                  <tr className="bg-black/20">
                    <td colSpan={4 + JUDGES.length} className="p-3">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-muted">
                            <th className="py-1 text-left">Criterio</th>
                            {JUDGES.map((j) => (
                              <th key={j.id} className="py-1 text-center">
                                {j.name}
                              </th>
                            ))}
                            <th className="py-1 text-right">Suma</th>
                          </tr>
                        </thead>
                        <tbody>
                          {CRITERIA.map((c, ci) => (
                            <tr key={c.key} className="border-t border-white/5">
                              <td className="py-1">{c.name}</td>
                              {JUDGES.map((j) => {
                                const s = x.scores.find((s) => s.judge === j.id);
                                return (
                                  <td key={j.id} className="py-1 text-center tabular-nums">
                                    {s ? s.c[ci] : "–"}
                                  </td>
                                );
                              })}
                              <td className="py-1 text-right font-bold tabular-nums">{x.byCriterion[ci]}</td>
                            </tr>
                          ))}
                          <tr className="border-t border-white/20 font-bold">
                            <td className="py-1">Total</td>
                            {JUDGES.map((j) => (
                              <td key={j.id} className="py-1 text-center tabular-nums">
                                {x.scores.find((s) => s.judge === j.id)?.total ?? "–"}
                              </td>
                            ))}
                            <td className="py-1 text-right text-gold tabular-nums">
                              {x.total} / {MAX_TOTAL}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">Toca una fila para ver el desglose por juez y criterio.</p>
      </div>
      <Lightbox src={view} onClose={() => setView(null)} />
    </div>
  );
}

function PodiumEditor({ d, act }: { d: AdminData; act: Act }) {
  const r = d.results;
  const [sel, setSel] = useState<(number | null)[]>(r.podium);
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => [...r.ranking].sort((a, b) => a.id - b.id), [r.ranking]);
  const changed = sel.some((v, i) => v !== r.podium[i]);

  const save = async (value: (number | null)[]) => {
    setBusy(true);
    try {
      await act({ action: "podium", value });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card space-y-4 p-5">
      <div>
        <h3 className="font-bold">✋ Decisión del jurado</h3>
        <p className="text-sm text-muted">
          Si el jurado decide otro orden, fija aquí la foto de cada lugar. Lo que quede en &quot;Automático&quot; se llena por
          puntaje. Una persona solo puede recibir un premio.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {PRIZES.map((p, i) => (
          <label key={p.place} className="block text-sm">
            <span className="mb-1 block font-semibold">
              {p.label} · {money(p.amount)}
            </span>
            <select
              className="input w-full"
              value={sel[i] ?? ""}
              onChange={(e) => {
                const v = e.target.value ? Number(e.target.value) : null;
                setSel((cur) => cur.map((x, k) => (k === i ? v : x)));
              }}
            >
              <option value="">Automático (por puntaje)</option>
              {options.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.folio} · {x.participantName} · {x.total} pts
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-gold px-4 py-2 text-sm" disabled={!changed || busy} onClick={() => save(sel)}>
          Guardar podio
        </button>
        {r.manualPodium && (
          <button
            className="btn btn-ghost px-4 py-2 text-sm"
            disabled={busy}
            onClick={() => confirm("¿Volver al podio automático por puntaje?") && save(PRIZES.map(() => null))}
          >
            Volver a automático
          </button>
        )}
      </div>
    </div>
  );
}

function TieEditor({
  tie,
  byId,
  act,
}: {
  tie: AdminData["results"]["ties"][number];
  byId: Map<number, AdminData["results"]["ranking"][number]>;
  act: Act;
}) {
  const [order, setOrder] = useState<number[]>(tie.ids);
  const move = (i: number, dir: -1 | 1) =>
    setOrder((o) => {
      const n = [...o];
      [n[i], n[i + dir]] = [n[i + dir], n[i]];
      return n;
    });
  return (
    <div className="rounded-2xl bg-black/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          Empate a <b className="text-gold">{tie.total} pts</b> por el{" "}
          {tie.places.map((p) => `${p}º`).join(" / ")} lugar
        </div>
        <span className={`chip ${tie.resolved ? "bg-nopal/40" : "bg-chile/40"}`}>
          {tie.resolved ? "Resuelto por el jurado" : "Pendiente de resolver"}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">Ordena según la decisión del jurado (arriba = mejor lugar) y guarda.</p>
      <div className="mt-3 space-y-2">
        {order.map((id, i) => {
          const x = byId.get(id)!;
          return (
            <div key={id} className="flex items-center gap-3 rounded-xl bg-white/5 p-2">
              <span className="w-6 text-center font-bold text-gold">{i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.thumbUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <div className="flex-1 text-sm">
                <b>{x.folio}</b> · {x.participantName}
                <div className="text-xs text-muted">
                  {CRITERIA.map((c, ci) => `${c.short} ${x.byCriterion[ci]}`).join(" · ")}
                </div>
              </div>
              <button className="btn btn-ghost h-8 w-8 p-0" disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button className="btn btn-ghost h-8 w-8 p-0" disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
            </div>
          );
        })}
      </div>
      <button
        className="btn btn-gold mt-3 px-4 py-2 text-sm"
        onClick={async () => {
          for (let i = 0; i < order.length; i++) await act({ action: "tiebreak", id: order[i], value: i + 1 });
        }}
      >
        Guardar desempate
      </button>
    </div>
  );
}
