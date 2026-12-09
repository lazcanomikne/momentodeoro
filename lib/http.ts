import { NextResponse } from "next/server";

export function ok(data: unknown = { ok: true }, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function guard<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "Error inesperado";
    return fail(msg.startsWith("Falta") ? msg : "Ocurrió un error, intenta de nuevo.", 500);
  }
}
