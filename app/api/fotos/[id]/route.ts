import { participantId } from "@/lib/auth";
import { isOpen, q } from "@/lib/db";
import { fail, guard, ok } from "@/lib/http";
import { removeImage } from "@/lib/storage";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/fotos/[id]">) {
  return guard(async () => {
    const pid = await participantId();
    if (!pid) return fail("Tu sesión expiró.", 401);
    if (!(await isOpen())) return fail("La recepción de fotografías ya cerró.", 403);
    const { id } = await ctx.params;
    const rows = await q<{ url: string; thumb_url: string }>(
      "delete from photos where id=$1 and participant_id=$2 returning url, thumb_url",
      [Number(id), pid],
    );
    if (!rows.length) return fail("No se encontró la foto.", 404);
    await removeImage(rows[0].url);
    await removeImage(rows[0].thumb_url);
    return ok();
  });
}
