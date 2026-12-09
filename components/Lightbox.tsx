"use client";

import { useEffect } from "react";

export function Lightbox({ src, caption, onClose }: { src: string | null; caption?: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [src, onClose]);
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-3 backdrop-blur"
      onClick={onClose}
      role="dialog"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="max-h-[85dvh] max-w-full rounded-xl object-contain shadow-2xl" />
      {caption && <div className="mt-3 text-center text-ink">{caption}</div>}
      <button className="btn btn-ghost mt-4" onClick={onClose}>
        Cerrar
      </button>
    </div>
  );
}
