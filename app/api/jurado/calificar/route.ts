import { currentJudge } from "@/lib/auth";
import { CRITERIA } from "@/lib/config";
import { getSetting, q } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";

export async function POST(req: Request) {
  return guard(async () => {
    const judge = await currentJudge();
    if (!judge) return fail("Tu sesión expiró.", 401);
    if ((await getSetting("judging_locked")) === "1")
      return fail("La evaluación ya fue cerrada por la administración.", 403);

    const { photoId, score } = await req.json().catch(() => ({}));
    if (!Array.isArray(score) || score.length !== CRITERIA.length) return fail("Calificación inválida.");
    const vals = score.map((v: unknown) => Number(v));
    if (vals.some((n, i) => !Number.isInteger(n) || n < 0 || n > CRITERIA[i].max))
      return fail("Cada criterio va de 0 a 25 puntos.");
    const [photo] = await q<{ finalist: boolean }>("select finalist from photos where id=$1", [Number(photoId)]);
    if (!photo?.finalist) return fail("Esta foto ya no está entre las finalistas.", 404);
    await q(
      `insert into scores(photo_id, judge, c1, c2, c3, c4) values ($1,$2,$3,$4,$5,$6)
       on conflict (photo_id, judge) do update set c1=excluded.c1, c2=excluded.c2, c3=excluded.c3, c4=excluded.c4, updated_at=now()`,
      [Number(photoId), judge.id, ...vals],
    );
    return ok();
  });
}
