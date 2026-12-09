import { checkPin, hashPin, loginParticipant, logoutParticipant, participantId } from "@/lib/auth";
import { EVENT, folio } from "@/lib/config";
import { getDeadline, q } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";

type P = { id: number; name: string; tipo: string; pin_hash: string };
type Ph = { id: number; url: string; thumb_url: string; created_at: string };

const nameKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Estado del participante: sesión, fotos y fecha de cierre. */
export async function GET() {
  return guard(async () => {
    const deadline = await getDeadline();
    const id = await participantId();
    let me = null;
    if (id) {
      const [p] = await q<P>("select id, name, tipo from participants where id=$1", [id]);
      if (p) {
        const photos = await q<Ph>(
          "select id, url, thumb_url, created_at from photos where participant_id=$1 order by id",
          [id],
        );
        me = {
          id: p.id,
          name: p.name,
          tipo: p.tipo,
          photos: photos.map((f) => ({ id: f.id, folio: folio(f.id), url: f.url, thumbUrl: f.thumb_url })),
        };
      }
    }
    return ok({
      me,
      deadline: deadline.toISOString(),
      open: Date.now() < deadline.getTime(),
      maxPhotos: EVENT.maxPhotos,
      now: new Date().toISOString(),
    });
  });
}

/** Registro o ingreso con nombre + PIN. */
export async function POST(req: Request) {
  return guard(async () => {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
    const pin = String(body.pin ?? "").trim();
    const tipo = body.tipo === "empleado" ? "empleado" : "invitado";
    if (name.length < 3) return fail("Escribe tu nombre completo.");
    if (name.length > 80) return fail("El nombre es muy largo.");
    if (!/^\d{4}$/.test(pin)) return fail("El PIN debe ser de 4 dígitos.");

    const key = nameKey(name);
    const [existing] = await q<P>("select id, name, tipo, pin_hash from participants where name_key=$1", [key]);
    if (existing) {
      if (!checkPin(pin, existing.pin_hash)) {
        await new Promise((r) => setTimeout(r, 600));
        return fail(
          "Ese nombre ya está registrado y el PIN no coincide. Si eres otra persona, agrega tu segundo apellido.",
          401,
        );
      }
      await loginParticipant(existing.id);
      return ok({ ok: true, returning: true });
    }

    const deadline = await getDeadline();
    if (Date.now() >= deadline.getTime()) return fail("La recepción de fotografías ya cerró.", 403);

    const [created] = await q<{ id: number }>(
      "insert into participants(name, name_key, tipo, pin_hash) values ($1,$2,$3,$4) on conflict (name_key) do nothing returning id",
      [name, key, tipo, hashPin(pin)],
    );
    if (!created) return fail("Ese nombre se acaba de registrar. Intenta de nuevo.", 409);
    await loginParticipant(created.id);
    return ok({ ok: true, returning: false });
  });
}

export async function DELETE() {
  await logoutParticipant();
  return ok();
}
