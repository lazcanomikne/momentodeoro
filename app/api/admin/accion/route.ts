import { hashPin, isAdmin } from "@/lib/auth";
import { q, setSetting } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";
import { removeImage } from "@/lib/storage";

export async function POST(req: Request) {
  return guard(async () => {
    if (!(await isAdmin())) return fail("Sesión de administración expirada.", 401);
    const b = await req.json().catch(() => ({}));
    const id = Number(b.id);

    switch (b.action) {
      case "finalist":
        await q("update photos set finalist=$2 where id=$1", [id, !!b.value]);
        return ok();

      case "allFinalists":
        await q("update photos set finalist=$1", [!!b.value]);
        return ok();

      case "tiebreak": {
        const v = b.value === null || b.value === "" ? null : Number(b.value);
        await q("update photos set tiebreak=$2 where id=$1", [id, Number.isFinite(v) ? v : null]);
        return ok();
      }

      case "deletePhoto": {
        const rows = await q<{ url: string; thumb_url: string }>(
          "delete from photos where id=$1 returning url, thumb_url",
          [id],
        );
        for (const r of rows) {
          await removeImage(r.url);
          await removeImage(r.thumb_url);
        }
        return ok();
      }

      case "deleteParticipant": {
        const rows = await q<{ url: string; thumb_url: string }>(
          "select url, thumb_url from photos where participant_id=$1",
          [id],
        );
        await q("delete from participants where id=$1", [id]);
        for (const r of rows) {
          await removeImage(r.url);
          await removeImage(r.thumb_url);
        }
        return ok();
      }

      case "resetPin": {
        const pin = String(b.pin ?? "");
        if (!/^\d{4}$/.test(pin)) return fail("El PIN debe ser de 4 dígitos.");
        await q("update participants set pin_hash=$2 where id=$1", [id, hashPin(pin)]);
        return ok();
      }

      case "deadline": {
        const d = new Date(String(b.value));
        if (Number.isNaN(d.getTime())) return fail("Fecha inválida.");
        await setSetting("deadline", d.toISOString());
        return ok();
      }

      case "lockJudging":
        await setSetting("judging_locked", b.value ? "1" : "0");
        return ok();

      default:
        return fail("Acción desconocida.");
    }
  });
}
