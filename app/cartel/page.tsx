"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { InovatechLogo, PapelPicado, Star } from "@/components/Brand";

/** Cartel imprimible con el QR para que los asistentes suban sus fotos. */
export default function CartelPage() {
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = window.location.origin;
    setUrl(u.replace(/^https?:\/\//, ""));
    QRCode.toDataURL(u, { width: 900, margin: 1, color: { dark: "#130d2e", light: "#ffffff" } }).then(setQr);
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      <PapelPicado count={12} />
      <div className="flex w-full max-w-2xl flex-1 flex-col items-center px-6 pb-10 text-center">
        <InovatechLogo className="mt-2 h-9 w-auto" />
        <div className="mt-6 text-sm uppercase tracking-[0.4em] text-muted">Concurso de fotografía</div>
        <h1 className="mt-2 font-western text-6xl gold-text sm:text-7xl">Momento de Oro</h1>
        <div className="mt-3 flex items-center gap-2 uppercase tracking-[0.3em]">
          <Star className="h-5 w-5" /> Posada Norteña 2026 <Star className="h-5 w-5" />
        </div>

        <div className="mt-8 rounded-[2rem] bg-white p-4 shadow-2xl ring-8 ring-gold/70">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="Código QR" className="h-72 w-72 sm:h-80 sm:w-80" /> : <div className="h-72 w-72" />}
        </div>
        <p className="mt-4 text-2xl font-bold">Escanea y sube tus fotos</p>
        <p className="text-muted">{url}</p>

        <div className="mt-8 grid w-full gap-3 text-left sm:grid-cols-3">
          {[
            ["1", "Escanea el código", "Registra tu nombre y un PIN de 4 dígitos."],
            ["2", "Sube hasta 3 fotos", "Cámbialas cuando captures una mejor."],
            ["3", "Antes de las 17:00", "Viernes 11 de diciembre. ¡Premiación 18:50!"],
          ].map(([n, t, s]) => (
            <div key={n} className="card p-4">
              <div className="font-western text-3xl text-gold">{n}</div>
              <div className="font-bold">{t}</div>
              <div className="text-sm text-muted">{s}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3 text-lg">
          <span className="chip px-4 py-2 text-base">🥇 $2,000</span>
          <span className="chip px-4 py-2 text-base">🥈 $1,000</span>
          <span className="chip px-4 py-2 text-base">🥉 $500</span>
        </div>
        <p className="mt-4 text-xs text-muted">Participan colaboradores Inovatech e invitados.</p>
      </div>
    </main>
  );
}
