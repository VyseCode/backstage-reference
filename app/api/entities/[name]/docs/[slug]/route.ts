import { getEntity, saveDoc } from "@/lib/catalog";
import { techDocSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ name: string; slug: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { name, slug } = await params;
  const entity = await getEntity(name);
  if (!entity) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
  const { connectDb } = await import("@/lib/db");
  const TechDoc = (await import("@/models/tech-doc")).default;
  await connectDb();
  const doc = await TechDoc.findOne({ entity: name.toLowerCase(), slug: slug.toLowerCase() }).lean();
  return doc ? Response.json({ doc }) : Response.json({ error: "TechDocs page not found." }, { status: 404 });
}

export async function PUT(request: Request, { params }: Context) {
  const { name, slug } = await params;
  const parsed = techDocSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid documentation." }, { status: 400 });
  const entity = await getEntity(name);
  if (!entity) return Response.json({ error: "Catalog entity not found." }, { status: 404 });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return Response.json({ error: "Invalid page slug." }, { status: 400 });
  try {
    const doc = await saveDoc(name, slug, parsed.data.title, parsed.data.summary, parsed.data.content);
    return Response.json({ doc });
  } catch (error) {
    console.error("TechDocs update failed", error);
    return Response.json({ error: "Unable to save TechDocs page." }, { status: 500 });
  }
}
