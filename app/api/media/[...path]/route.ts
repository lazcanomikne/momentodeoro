import { readLocalOrPrivate } from "@/lib/storage";

/** Sirve imágenes guardadas localmente (desarrollo) o en un Blob store privado. */
export async function GET(_req: Request, ctx: RouteContext<"/api/media/[...path]">) {
  const { path } = await ctx.params;
  const p = decodeURIComponent(path.join("/"));
  if (p.includes("..")) return new Response("Not found", { status: 404 });
  const file = await readLocalOrPrivate(p);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body, {
    headers: { "Content-Type": file.type, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
