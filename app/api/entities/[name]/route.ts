import { deleteEntity, getEntityDetails, updateEntity } from "@/lib/catalog";
import { connectDb } from "@/lib/db";
import { entityUpdateSchema } from "@/lib/validation";
import Entity from "@/models/entity";
import Owner from "@/models/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ name: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { name } = await params;
    const details = await getEntityDetails(name);
    if (!details.entity) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
    return Response.json(details);
  } catch (error) {
    console.error("Entity details failed", error);
    return Response.json({ error: "Unable to load entity details." }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { name } = await params;
    const parsed = entityUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid metadata.", issues: parsed.error.issues }, { status: 400 });
    await connectDb();
    if (parsed.data.owner && !await Owner.exists({ slug: parsed.data.owner })) {
      return Response.json({ error: "Choose an owner team from the catalog." }, { status: 400 });
    }
    const entity = await updateEntity(name, parsed.data);
    if (!entity) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
    return Response.json({ entity });
  } catch (error) {
    console.error("Entity update failed", error);
    return Response.json({ error: "Unable to update entity metadata." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { name } = await params;
    await connectDb();
    const dependent = await Entity.findOne({ dependsOn: name.toLowerCase() }).select("name title").lean();
    if (dependent) return Response.json({ error: `Remove this dependency from ${dependent.title} before deleting the entity.` }, { status: 409 });
    const deleted = await deleteEntity(name);
    if (!deleted) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
    return Response.json({ deleted: name.toLowerCase() });
  } catch (error) {
    console.error("Entity delete failed", error);
    return Response.json({ error: "Unable to remove catalog entity." }, { status: 500 });
  }
}
