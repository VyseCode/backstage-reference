import { getEntity, saveDefinition } from "@/lib/catalog";
import { apiDefinitionSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ name: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { name } = await params;
  const entity = await getEntity(name);
  if (!entity) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
  const { getEntityDetails } = await import("@/lib/catalog");
  const details = await getEntityDetails(name);
  return Response.json({ definition: details.definition });
}

export async function PUT(request: Request, { params }: Context) {
  const { name } = await params;
  const parsed = apiDefinitionSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid API definition." }, { status: 400 });
  const entity = await getEntity(name);
  if (!entity || entity.kind !== "API") return Response.json({ error: "Choose an API catalog entity." }, { status: 404 });
  if (!parsed.data.definition.trim()) return Response.json({ error: "Definition text cannot be empty." }, { status: 400 });
  try {
    const definition = await saveDefinition(name, parsed.data);
    return Response.json({ definition });
  } catch (error) {
    console.error("API definition update failed", error);
    return Response.json({ error: "Unable to save API definition." }, { status: 500 });
  }
}
