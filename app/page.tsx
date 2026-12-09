"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Header, Star, Title } from "@/components/Brand";
import { Countdown, useCountdown } from "@/components/Countdown";
import { Lightbox } from "@/components/Lightbox";
import { api, fmtDate, prepareImage } from "@/lib/client";

type Photo = { id: number; folio: string; url: string; thumbUrl: string };
type State = {
  me: { id: number; name: string; tipo: string; photos: Photo[] } | null;
  deadline: string;
  open: boolean;
  maxPhotos: number;
  now: string;
};

export default function ParticipantePage() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setState(await api<State>("/api/participante"));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const left = useCountdown(state?.deadline, state?.now, load);
  const open = state ? state.open && left !== 0 : true;

  return (
    <main className="pb-16">
      <Header
        right={
          state?.me ? (
            <button
              className="text-sm text-muted underline-offset-4 hover:underline"
              onClick={async () => {
                await api("/api/participante", { method: "DELETE" });
                load();
              }}
            >
              Salir
            </button>
          ) : null
        }
      />
      <div className="mx-auto max-w-lg px-4">
        <div className="mt-6 rise">
          <Title />
        </div>

        {!state && !error && <p className="mt-10 text-center text-muted">Cargando…</p>}
        {error && !state && <p className="mt-10 text-center text-chile">{error}</p>}

        {state && (
          <>
            <section className="mt-6 text-center rise" style={{ animationDelay: ".1s" }}>
              {open ? (
                <>
                  <p className="text-sm text-muted">La recepción de fotos cierra en</p>
                  <div className="mt-2">
                    <Countdown ms={left} />
                  </div>
                  <p className="mt-2 text-xs text-muted capitalize">{fmtDate(state.deadline)} h</p>
                </>
              ) : (
                <div className="card mx-auto px-5 py-4">
                  <p className="font-bold text-gold">La recepción de fotografías ya cerró</p>
                  <p className="mt-1 text-sm text-muted">
                    ¡Gracias por participar! El jurado ya está evaluando. Nos vemos en la premiación a las 18:50 h.
                  </p>
                </div>
              )}
            </section>

            {state.me ? (
              <MyPhotos state={state} open={open} reload={load} />
            ) : open ? (
              <Access onDone={load} />
            ) : null}
          </>
        )}

        <footer className="mt-14 flex justify-center gap-6 text-xs text-muted/70">
          <Link href="/jurado" className="hover:text-ink">
            Jurado
          </Link>
          <Link href="/admin" className="hover:text-ink">
            Administración
          </Link>
        </footer>
      </div>
    </main>
  );
}

function Access({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [tipo, setTipo] = useState<"empleado" | "invitado">("empleado");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <section className="card mt-8 p-5 sm:p-6 rise" style={{ animationDelay: ".2s" }}>
      <h2 className="text-xl font-bold">Participa en el concurso</h2>
      <ul className="mt-2 space-y-1 text-sm text-muted">
        <li>📸 Sube hasta <b className="text-ink">3 fotografías</b> de la posada.</li>
        <li>🔁 Puedes cambiarlas o borrarlas hasta la hora de cierre.</li>
        <li>🏆 Premios: $2,000 · $1,000 · $500</li>
      </ul>
      <form
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await api("/api/participante", { method: "POST", json: { name, pin, tipo } });
            onDone();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Tu nombre completo</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre y apellido"
            autoComplete="name"
            required
          />
        </label>
        <div>
          <span className="mb-1 block text-sm font-semibold">Participo como</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["empleado", "Colaborador Inovatech"],
                ["invitado", "Invitado"],
              ] as const
            ).map(([v, l]) => (
              <button
                type="button"
                key={v}
                onClick={() => setTipo(v)}
                className={`rounded-2xl px-3 py-3 text-sm font-semibold ring-1 transition ${
                  tipo === v ? "bg-gold/20 text-gold ring-gold" : "bg-black/20 text-muted ring-white/15"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Crea un PIN de 4 dígitos</span>
          <input
            className="input tracking-[0.6em] text-center font-bold"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="••••"
            required
          />
          <span className="mt-1 block text-xs text-muted">
            Lo usarás para volver a entrar desde otro celular. Si ya te registraste, escribe tu mismo nombre y PIN.
          </span>
        </label>
        {err && <p className="rounded-xl bg-chile/20 px-3 py-2 text-sm text-red-200">{err}</p>}
        <button className="btn btn-gold w-full text-lg" disabled={busy || name.trim().length < 3 || pin.length !== 4}>
          {busy ? "Entrando…" : "Entrar y subir fotos"}
        </button>
      </form>
    </section>
  );
}

function MyPhotos({ state, open, reload }: { state: State; open: boolean; reload: () => Promise<void> }) {
  const me = state.me!;
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<number | null>(null); // id a sustituir o null para nueva
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; m: string } | null>(null);
  const [view, setView] = useState<Photo | null>(null);

  const pick = (replaceId: number | null) => {
    target.current = replaceId;
    input.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const replaceId = target.current;
    setMsg(null);
    setBusy(replaceId ? `r${replaceId}` : "new");
    try {
      const { full, thumb } = await prepareImage(file);
      const fd = new FormData();
      fd.append("photo", full.blob, "foto.jpg");
      fd.append("thumb", thumb.blob, "thumb.jpg");
      fd.append("width", String(full.w));
      fd.append("height", String(full.h));
      if (replaceId) fd.append("replaceId", String(replaceId));
      const r = await api<{ folio: string }>("/api/fotos", { method: "POST", body: fd });
      await reload();
      setMsg({ t: "ok", m: `¡Listo! Tu foto quedó registrada con el folio ${r.folio}.` });
    } catch (e) {
      setMsg({ t: "err", m: (e as Error).message });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async (p: Photo) => {
    if (!confirm(`¿Eliminar la foto ${p.folio}? Esta acción no se puede deshacer.`)) return;
    setBusy(`d${p.id}`);
    try {
      await api(`/api/fotos/${p.id}`, { method: "DELETE" });
      await reload();
      setMsg({ t: "ok", m: "Foto eliminada. Puedes subir otra." });
    } catch (e) {
      setMsg({ t: "err", m: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const slots = Array.from({ length: state.maxPhotos }, (_, i) => me.photos[i] ?? null);

  return (
    <section className="mt-8 rise" style={{ animationDelay: ".2s" }}>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">¡Bienvenido a la posada!</p>
          <h2 className="text-2xl font-bold">{me.name}</h2>
        </div>
        <span className="chip text-gold">
          <Star className="h-3.5 w-3.5" /> {me.photos.length}/{state.maxPhotos} fotos
        </span>
      </div>

      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {msg && (
        <p
          className={`mt-4 rounded-xl px-3 py-2 text-sm ${
            msg.t === "ok" ? "bg-nopal/25 text-green-100" : "bg-chile/25 text-red-100"
          }`}
        >
          {msg.m}
        </p>
      )}

      <div className="mt-4 space-y-4">
        {slots.map((p, i) =>
          p ? (
            <article key={p.id} className="card overflow-hidden">
              <button className="block w-full" onClick={() => setView(p)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbUrl} alt={`Foto ${p.folio}`} className="aspect-[4/3] w-full object-cover" />
              </button>
              <div className="flex items-center justify-between gap-2 p-3">
                <span className="chip text-gold">Folio {p.folio}</span>
                {open && (
                  <div className="flex gap-2">
                    <button className="btn btn-ghost px-3 py-2 text-sm" disabled={!!busy} onClick={() => pick(p.id)}>
                      {busy === `r${p.id}` ? "Subiendo…" : "Sustituir"}
                    </button>
                    <button className="btn btn-ghost px-3 py-2 text-sm" disabled={!!busy} onClick={() => remove(p)}>
                      {busy === `d${p.id}` ? "…" : "Eliminar"}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ) : (
            <button
              key={`empty-${i}`}
              disabled={!open || !!busy}
              onClick={() => pick(null)}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gold/40 bg-black/15 text-gold transition hover:border-gold hover:bg-gold/5 disabled:opacity-40"
            >
              {busy === "new" && i === me.photos.length ? (
                <>
                  <span className="h-10 w-10 animate-spin rounded-full border-4 border-gold/30 border-t-gold" />
                  <span className="font-semibold">Subiendo tu foto…</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.8l1.2-2h7l1.2 2h1.8A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span className="text-lg font-bold">{open ? `Agregar foto ${i + 1}` : "Sin foto"}</span>
                  {open && <span className="text-xs text-muted">Toma una foto o elígela de tu galería</span>}
                </>
              )}
            </button>
          ),
        )}
      </div>

      <Lightbox src={view?.url ?? null} caption={view ? `Folio ${view.folio}` : null} onClose={() => setView(null)} />
    </section>
  );
}
