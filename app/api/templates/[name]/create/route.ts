import { createFromTemplate, getTemplateByName } from "@/lib/catalog";
import { connectDb } from "@/lib/db";
import { templateCreateSchema, type EntityCreateInput } from "@/lib/validation";
import Owner from "@/models/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ name: string }> };

export async function POST(request: Request, { params }: Context) {
  const { name } = await params;
  const template = await getTemplateByName(name);
  if (!template) return Response.json({ error: "Template not found." }, { status: 404 });
  const parsed = templateCreateSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid template parameters." }, { status: 400 });
  try {
    await connectDb();
    if (!await Owner.exists({ slug: parsed.data.owner })) return Response.json({ error: "Choose an owner team from the catalog." }, { status: 400 });
    const input: EntityCreateInput = {
      ...parsed.data,
      kind: "Component",
      system: "northstar-platform",
      dependsOn: [],
      repoUrl: "",
      createdFrom: template.preset,
    };
    const entity = await createFromTemplate(template.preset, input);
    return Response.json({
      entity,
      simulation: "Catalog record created locally. No template tasks, shell commands, files, repositories, or external services were invoked.",
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) return Response.json({ error: "That component name is already in the catalog." }, { status: 409 });
    console.error("Template simulation failed", error);
    return Response.json({ error: "Unable to create local catalog entry." }, { status: 500 });
  }
}
