import { createEntity, listEntities } from "@/lib/catalog";
import { connectDb } from "@/lib/db";
import { entityCreateSchema } from "@/lib/validation";
import Owner from "@/models/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const [entities, owners] = await Promise.all([listEntities(), Owner.find().lean()]);
    const q = url.searchParams.get("q")?.toLowerCase().trim() ?? "";
    const kind = url.searchParams.get("kind") ?? "";
    const lifecycle = url.searchParams.get("lifecycle") ?? "";
    const owner = url.searchParams.get("owner") ?? "";
    const filtered = entities.filter((entity) =>
      (!q || [entity.name, entity.title, entity.description, ...entity.tags].join(" ").toLowerCase().includes(q)) &&
      (!kind || entity.kind === kind) &&
      (!lifecycle || entity.lifecycle === lifecycle) &&
      (!owner || entity.owner === owner),
    );
    return Response.json({ entities: filtered, owners });
  } catch (error) {
    console.error("Entity list failed", error);
    return Response.json({ error: "Unable to load catalog entities." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = entityCreateSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid entity.", issues: parsed.error.issues }, { status: 400 });
    await connectDb();
    const owner = await Owner.findOne({ slug: parsed.data.owner }).lean();
    if (!owner) return Response.json({ error: "Choose an owner team from the catalog." }, { status: 400 });
    const entity = await createEntity(parsed.data);
    return Response.json({ entity }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return Response.json({ error: "That component name is already in the catalog." }, { status: 409 });
    }
    console.error("Entity create failed", error);
    return Response.json({ error: "Unable to create the catalog entity." }, { status: 500 });
  }
}
