import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

const LOCAL_DIR = path.join(process.cwd(), ".data", "media");
const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;

/** Guarda una imagen JPEG y regresa la URL para mostrarla. El nombre es aleatorio (no revela al autor). */
export async function saveImage(data: Buffer, kind: "full" | "thumb") {
  const name = `${randomUUID()}-${kind}.jpg`;
  if (blobEnabled()) {
    const access = (process.env.BLOB_ACCESS as "public" | "private") || "public";
    try {
      const r = await put(`fotos/${name}`, data, {
        access,
        contentType: "image/jpeg",
        addRandomSuffix: false,
      } as Parameters<typeof put>[2]);
      return access === "private" ? `/api/media/${encodeURIComponent(r.pathname)}` : r.url;
    } catch (e) {
      // Si el store es privado y no se configuró BLOB_ACCESS, se reintenta como privado.
      if (access === "public" && /private/i.test(String(e))) {
        const r = await put(`fotos/${name}`, data, {
          access: "private",
          contentType: "image/jpeg",
          addRandomSuffix: false,
        } as Parameters<typeof put>[2]);
        return `/api/media/${encodeURIComponent(r.pathname)}`;
      }
      throw e;
    }
  }
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), data);
  return `/api/media/${name}`;
}

export async function removeImage(url: string) {
  try {
    if (url.startsWith("/api/media/")) {
      const p = decodeURIComponent(url.slice("/api/media/".length));
      if (blobEnabled()) await del(p);
      else await unlink(path.join(LOCAL_DIR, path.basename(p)));
    } else if (blobEnabled()) {
      await del(url);
    }
  } catch {
    // borrar el archivo es "best effort"
  }
}

export async function readLocalOrPrivate(p: string): Promise<{ body: BodyInit; type: string } | null> {
  if (blobEnabled()) {
    const { get } = await import("@vercel/blob");
    const r = await get(p, { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return { body: r.stream, type: r.blob.contentType || "image/jpeg" };
  }
  try {
    const buf = await readFile(path.join(LOCAL_DIR, path.basename(p)));
    return { body: new Uint8Array(buf), type: "image/jpeg" };
  } catch {
    return null;
  }
}
