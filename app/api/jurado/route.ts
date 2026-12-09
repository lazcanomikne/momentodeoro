import { currentJudge, loginJudge, logoutJudge, verifyJudge } from "@/lib/auth";
import { CRITERIA, JUDGES, folio } from "@/lib/config";
import { q } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";

type Row = { id: number; url: string; thumb_url: string; width: number | null; height: number | null; c1: number | null; c2: number | null; c3: number | null; c4: number | null };

/**
 * Datos del juez: SOLO folio + imagen de las finalistas y SUS propias calificaciones.
 * Nunca se envía el nombre del autor ni las calificaciones de otros jueces.
 */
export async function GET() {
  return guard(async () => {
    const judge = await currentJudge();
    if (!judge) return ok({ judge: null, judges: JUDGES.map((j) => ({ id: j.id, name: j.name })) });
    const rows = await q<Row>(
      `select ph.id, ph.url, ph.thumb_url, ph.width, ph.height, s.c1, s.c2, s.c3, s.c4
         from photos ph
         left join scores s on s.photo_id = ph.id and s.judge = $1
        where ph.finalist
        order by ph.id`,
      [judge.id],
    );
    return ok({
      judge: { id: judge.id, name: judge.name },
      criteria: CRITERIA,
      photos: rows.map((r) => ({
        id: r.id,
        folio: folio(r.id),
        url: r.url,
        thumbUrl: r.thumb_url,
        width: r.width,
        height: r.height,
        score: r.c1 == null ? null : [r.c1, r.c2, r.c3, r.c4],
      })),
    });
  });
}

/** Ingreso del juez con su código personal. */
export async function POST(req: Request) {
  return guard(async () => {
    const { judge, code } = await req.json().catch(() => ({}));
    if (!verifyJudge(String(judge ?? ""), String(code ?? ""))) {
      await new Promise((r) => setTimeout(r, 600));
      return fail("Código incorrecto.", 401);
    }
    await loginJudge(judge);
    return ok();
  });
}

export async function DELETE() {
  await logoutJudge();
  return ok();
}
