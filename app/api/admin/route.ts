import { isAdmin, loginAdmin, logoutAdmin, verifyAdmin } from "@/lib/auth";
import { JUDGES, folio } from "@/lib/config";
import { getDeadline, getSetting, q } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";
import { computeResults } from "@/lib/results";

type P = { id: number; name: string; tipo: string; created_at: string };
type Ph = { id: number; participant_id: number; url: string; thumb_url: string; finalist: boolean; tiebreak: number | null; created_at: string; n_scores: number };

export async function GET() {
  return guard(async () => {
    if (!(await isAdmin())) return ok({ admin: false });
    const [participants, photos, progress, results, deadline, locked] = await Promise.all([
      q<P>("select id, name, tipo, created_at from participants order by created_at"),
      q<Ph>(
        `select ph.id, ph.participant_id, ph.url, ph.thumb_url, ph.finalist, ph.tiebreak, ph.created_at,
                (select count(*)::int from scores s where s.photo_id = ph.id) as n_scores
           from photos ph order by ph.id`,
      ),
      q<{ judge: string; n: number }>(
        `select s.judge, count(*)::int as n from scores s join photos ph on ph.id=s.photo_id
          where ph.finalist group by s.judge`,
      ),
      computeResults(),
      getDeadline(),
      getSetting("judging_locked"),
    ]);
    const finalists = photos.filter((p) => p.finalist).length;
    return ok({
      admin: true,
      now: new Date().toISOString(),
      deadline: deadline.toISOString(),
      open: Date.now() < deadline.getTime(),
      judgingLocked: locked === "1",
      participants: participants.map((p) => ({
        id: p.id,
        name: p.name,
        tipo: p.tipo,
        createdAt: p.created_at,
        photos: photos.filter((f) => f.participant_id === p.id).map((f) => f.id),
      })),
      photos: photos.map((f) => ({
        id: f.id,
        folio: folio(f.id),
        participantId: f.participant_id,
        url: f.url,
        thumbUrl: f.thumb_url,
        finalist: f.finalist,
        tiebreak: f.tiebreak,
        createdAt: f.created_at,
        nScores: f.n_scores,
      })),
      judges: JUDGES.map((j) => ({
        id: j.id,
        name: j.name,
        scored: progress.find((p) => p.judge === j.id)?.n ?? 0,
        total: finalists,
      })),
      results,
    });
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const { password } = await req.json().catch(() => ({}));
    if (!verifyAdmin(String(password ?? ""))) {
      await new Promise((r) => setTimeout(r, 600));
      return fail("Contraseña incorrecta.", 401);
    }
    await loginAdmin();
    return ok();
  });
}

export async function DELETE() {
  await logoutAdmin();
  return ok();
}
