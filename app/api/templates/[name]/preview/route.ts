import { getTemplateByName } from "@/lib/catalog";
import { templateCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ name: string }> };

export async function POST(request: Request, { params }: Context) {
  const { name } = await params;
  const template = await getTemplateByName(name);
  if (!template) return Response.json({ error: "Template not found." }, { status: 404 });
  const parsed = templateCreateSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid template parameters." }, { status: 400 });
  const { name: componentName, title, owner, description, tags } = parsed.data;
  const files = template.preset === "node-service"
    ? [
      { path: "catalog-info.yaml", preview: `kind: Component\nmetadata:\n  name: ${componentName}\n  title: ${title}\n  description: ${description || "A new Northstar service"}\n  tags: [${tags.join(", ")}]\nspec:\n  type: service\n  lifecycle: experimental\n  owner: ${owner}` },
      { path: "README.md", preview: `# ${title}\n\n${description || "A new Northstar service"}\n\nOwner: ${owner}` },
      { path: "src/index.ts", preview: `export const serviceName = "${componentName}";\n// Preview only — no files are written or commands executed.` },
    ]
    : template.preset === "web-app"
      ? [
        { path: "catalog-info.yaml", preview: `kind: Component\nmetadata:\n  name: ${componentName}\n  title: ${title}\n  tags: [${tags.join(", ")}]\nspec:\n  type: website\n  lifecycle: experimental\n  owner: ${owner}` },
        { path: "README.md", preview: `# ${title}\n\n${description || "A Northstar web experience"}` },
        { path: "src/app/page.tsx", preview: `export default function Page() { return <main>${title}</main>; }\n// Preview only — not executed.` },
      ]
      : [
        { path: "catalog-info.yaml", preview: `kind: Component\nmetadata:\n  name: ${componentName}\n  title: ${title}\n  tags: [${tags.join(", ")}]\nspec:\n  type: library\n  lifecycle: experimental\n  owner: ${owner}` },
        { path: "README.md", preview: `# ${title}\n\n${description || "A shared Northstar package"}` },
        { path: "src/index.ts", preview: `export {};\n// Preview only — no package is built or published.` },
      ];
  return Response.json({
    mode: "simulation",
    warning: "This preview is illustrative only. It does not write files, execute commands, create a repository, or contact external services.",
    template: { name: template.name, title: template.title, preset: template.preset },
    parameters: parsed.data,
    catalogEntry: { ...parsed.data, kind: "Component", lifecycle: parsed.data.lifecycle, system: "northstar-platform", dependsOn: [], repoUrl: "" },
    files,
  });
}
