import { connectDb } from "@/lib/db";
import Activity from "@/models/activity";
import ApiDefinition from "@/models/api-definition";
import Entity, { type EntityRecord } from "@/models/entity";
import Owner from "@/models/owner";
import Scorecard from "@/models/scorecard";
import TechDoc from "@/models/tech-doc";
import Template from "@/models/template";
import type { EntityCreateInput } from "@/lib/validation";

export async function listEntities() {
  await connectDb();
  return Entity.find().sort({ kind: 1, title: 1 }).lean();
}

export async function getEntity(name: string) {
  await connectDb();
  return Entity.findOne({ name: name.toLowerCase() }).lean();
}

export async function getSnapshot() {
  await connectDb();
  const [entities, owners, docs, definitions, scorecards, templates, activity] = await Promise.all([
    Entity.find().sort({ kind: 1, title: 1 }).lean(),
    Owner.find().sort({ name: 1 }).lean(),
    TechDoc.find().sort({ entity: 1, order: 1 }).lean(),
    ApiDefinition.find().sort({ entity: 1 }).lean(),
    Scorecard.find().sort({ entity: 1 }).lean(),
    Template.find().sort({ title: 1 }).lean(),
    Activity.find().sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  return { entities, owners, docs, definitions, scorecards, templates, activity };
}

export async function writeActivity(action: string, entity = "", detail = "", category: "catalog" | "docs" | "template" | "api" = "catalog") {
  await Activity.create({ actor: "Alex Morgan", action, entity, detail, category });
}

export async function createEntity(input: EntityCreateInput) {
  await connectDb();
  const created = await Entity.create(input);
  await Scorecard.create({
    entity: input.name,
    checks: [
      { id: "owner-set", title: "Has an owner", description: "An accountable team is assigned.", status: "passing", category: "Ownership" },
      { id: "docs-set", title: "Documentation available", description: "Add a TechDocs page for this component.", status: "warning", category: "Documentation" },
      { id: "lifecycle-set", title: "Lifecycle declared", description: "Lifecycle is recorded in the catalog.", status: "passing", category: "Catalog quality" },
    ],
  });
  await writeActivity("created a catalog component", input.name, input.title);
  return created.toObject() as EntityRecord;
}

export async function updateEntity(name: string, fields: Partial<EntityCreateInput>) {
  await connectDb();
  const updated = await Entity.findOneAndUpdate(
    { name: name.toLowerCase() },
    { $set: fields },
    { new: true, runValidators: true },
  );
  if (updated) await writeActivity("updated catalog metadata", name, Object.keys(fields).join(", "));
  return updated?.toObject() as EntityRecord | undefined;
}

export async function deleteEntity(name: string) {
  await connectDb();
  const key = name.toLowerCase();
  const existing = await Entity.findOne({ name: key }).lean();
  if (!existing) return false;
  await Promise.all([
    Entity.deleteOne({ name: key }),
    TechDoc.deleteMany({ entity: key }),
    ApiDefinition.deleteOne({ entity: key }),
    Scorecard.deleteOne({ entity: key }),
  ]);
  await writeActivity("removed catalog entity", key, existing.title);
  return true;
}

export async function getOwner(slug: string) {
  await connectDb();
  return Owner.findOne({ slug: slug.toLowerCase() }).lean();
}

export async function getEntityDetails(name: string) {
  await connectDb();
  const key = name.toLowerCase();
  const [entity, docs, definition, scorecard, owner] = await Promise.all([
    Entity.findOne({ name: key }).lean(),
    TechDoc.find({ entity: key }).sort({ order: 1 }).lean(),
    ApiDefinition.findOne({ entity: key }).lean(),
    Scorecard.findOne({ entity: key }).lean(),
    Entity.findOne({ name: key }).then(async (record) =>
      record ? Owner.findOne({ slug: record.owner }).lean() : null,
    ),
  ]);
  return { entity, docs, definition, scorecard, owner };
}

export async function saveDefinition(entity: string, definition: {
  protocol: "REST" | "GraphQL" | "gRPC" | "AsyncAPI";
  definition: string;
  version: string;
  visibility: "public" | "private";
}) {
  await connectDb();
  const saved = await ApiDefinition.findOneAndUpdate(
    { entity: entity.toLowerCase() },
    { $set: definition },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  await writeActivity("edited API definition", entity, `Saved ${definition.protocol} ${definition.version}`, "api");
  return saved;
}

export async function saveDoc(entity: string, slug: string, title: string, summary: string, content: string) {
  await connectDb();
  const saved = await TechDoc.findOneAndUpdate(
    { entity: entity.toLowerCase(), slug: slug.toLowerCase() },
    { $set: { title, summary, content, updatedBy: "Alex Morgan" } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  await writeActivity("updated TechDocs page", entity, title, "docs");
  return saved;
}

export async function getTemplateByName(name: string) {
  await connectDb();
  return Template.findOne({ name: name.toLowerCase() }).lean();
}

export async function createFromTemplate(
  preset: "node-service" | "web-app" | "library",
  input: EntityCreateInput,
) {
  const safeDefaults: Record<typeof preset, Pick<EntityCreateInput, "kind" | "system" | "dependsOn" | "repoUrl">> = {
    "node-service": { kind: "Component", system: "northstar-platform", dependsOn: [], repoUrl: "" },
    "web-app": { kind: "Component", system: "northstar-platform", dependsOn: [], repoUrl: "" },
    library: { kind: "Component", system: "northstar-platform", dependsOn: [], repoUrl: "" },
  };
  const result = await createEntity({ ...safeDefaults[preset], ...input });
  await Entity.updateOne({ name: input.name }, { $set: { createdFrom: preset } });
  await writeActivity("created a catalog entry from preview", input.name, "Local simulation only", "template");
  return result;
}
