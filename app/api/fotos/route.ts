import { participantId } from "@/lib/auth";
import { EVENT, folio } from "@/lib/config";
import { isOpen, q, tx } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";
import { removeImage, saveImage } from "@/lib/storage";

const MAX_BYTES = 4 * 1024 * 1024;

async function fileBuffer(f: FormDataEntryValue | null) {
  if (!f || typeof f === "string") return null;
  if (f.size > MAX_BYTES) throw new Error("big");
  const buf = Buffer.from(await f.arrayBuffer());
  // Validar que sea JPEG (la app comprime todo a JPEG en el celular)
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  return buf;
}

/** Sube una foto nueva o sustituye una existente (campo replaceId). */
export async function POST(req: Request) {
  return guard(async () => {
    const pid = await participantId();
    if (!pid) return fail("Tu sesión expiró. Vuelve a entrar con tu nombre y PIN.", 401);
    if (!(await isOpen())) return fail("La recepción de fotografías ya cerró.", 403);

    const form = await req.formData();
    let full: Buffer | null, thumb: Buffer | null;
    try {
      full = await fileBuffer(form.get("photo"));
      thumb = await fileBuffer(form.get("thumb"));
    } catch {
      return fail("La foto es demasiado pesada. Intenta de nuevo.", 413);
    }
    if (!full || !thumb) return fail("No se recibió una imagen válida.");
    const width = Number(form.get("width")) || null;
    const height = Number(form.get("height")) || null;
    const replaceId = Number(form.get("replaceId")) || null;

    // Validar cupo antes de subir archivos
    const [{ n }] = await q<{ n: number }>("select count(*)::int as n from photos where participant_id=$1", [pid]);
    if (!replaceId && n >= EVENT.maxPhotos)
      return fail(`Ya tienes ${EVENT.maxPhotos} fotos. Elimina o sustituye una para subir otra.`, 409);

    const [url, thumbUrl] = await Promise.all([saveImage(full, "full"), saveImage(thumb, "thumb")]);

    try {
      const result = await tx(async (c) => {
        await c.query("select id from participants where id=$1 for update", [pid]);
        let old: { url: string; thumb_url: string } | null = null;
        if (replaceId) {
          const r = await c.query("delete from photos where id=$1 and participant_id=$2 returning url, thumb_url", [
            replaceId,
            pid,
          ]);
          if (!r.rowCount) throw new Error("not-found");
          old = r.rows[0];
        }
        const cnt = await c.query("select count(*)::int as n from photos where participant_id=$1", [pid]);
        if (cnt.rows[0].n >= EVENT.maxPhotos) throw new Error("full");
        const ins = await c.query(
          "insert into photos(participant_id, url, thumb_url, width, height) values ($1,$2,$3,$4,$5) returning id",
          [pid, url, thumbUrl, width, height],
        );
        return { id: ins.rows[0].id as number, old };
      });
      if (result.old) {
        await removeImage(result.old.url);
        await removeImage(result.old.thumb_url);
      }
      return ok({ ok: true, id: result.id, folio: folio(result.id) });
    } catch (e) {
      await removeImage(url);
      await removeImage(thumbUrl);
      if (e instanceof Error && e.message === "full")
        return fail(`Ya tienes ${EVENT.maxPhotos} fotos. Elimina o sustituye una.`, 409);
      if (e instanceof Error && e.message === "not-found") return fail("No se encontró la foto a sustituir.", 404);
      throw e;
    }
  });
}
