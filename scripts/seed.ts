import { connectDb } from "../lib/db";
import Activity from "../models/activity";
import ApiDefinition from "../models/api-definition";
import Entity from "../models/entity";
import Owner from "../models/owner";
import Scorecard from "../models/scorecard";
import TechDoc from "../models/tech-doc";
import Template from "../models/template";

const owners = [
  { slug: "platform-foundations", name: "Platform Foundations", kind: "team", email: "platform@northstar.dev", avatar: "PF", description: "Core runtime, shared infrastructure, and developer experience.", members: ["Alex Morgan", "Ravi Shah", "Jules Kim"] },
  { slug: "checkout-experience", name: "Checkout Experience", kind: "team", email: "checkout@northstar.dev", avatar: "CE", description: "The customer checkout and payment journey.", members: ["Maya Chen", "Noah Williams"] },
  { slug: "identity-access", name: "Identity & Access", kind: "team", email: "identity@northstar.dev", avatar: "IA", description: "Authentication, authorization, and account security.", members: ["Imani Reed", "Omar Ali"] },
  { slug: "data-platform", name: "Data Platform", kind: "team", email: "data@northstar.dev", avatar: "DP", description: "Event pipelines, warehouse contracts, and analytics.", members: ["Jules Kim", "Ravi Shah"] },
  { slug: "developer-experience", name: "Developer Experience", kind: "team", email: "dx@northstar.dev", avatar: "DX", description: "Internal tooling and paved-road developer workflows.", members: ["Alex Morgan", "Maya Chen"] },
];

const entities = [
  { kind: "Component", name: "catalog-api", title: "Catalog API", description: "The source of truth for product and inventory reads across Northstar surfaces.", owner: "platform-foundations", lifecycle: "production", tags: ["go", "rest", "critical"], system: "commerce-platform", dependsOn: ["identity-service", "event-router"], repoUrl: "https://git.example.dev/northstar/catalog-api" },
  { kind: "Component", name: "checkout-web", title: "Checkout Web", description: "A fast, accessible checkout experience for Northstar customers.", owner: "checkout-experience", lifecycle: "production", tags: ["react", "web", "critical"], system: "commerce-platform", dependsOn: ["payments-api", "identity-service"], repoUrl: "https://git.example.dev/northstar/checkout-web" },
  { kind: "Component", name: "identity-service", title: "Identity Service", description: "Session, token, and account identity services for the Northstar ecosystem.", owner: "identity-access", lifecycle: "production", tags: ["kotlin", "auth", "critical"], system: "identity-platform", dependsOn: ["event-router"], repoUrl: "https://git.example.dev/northstar/identity-service" },
  { kind: "Component", name: "event-router", title: "Event Router", description: "Routes domain events to internal consumers with retries and schema checks.", owner: "data-platform", lifecycle: "production", tags: ["kafka", "events", "platform"], system: "data-platform", dependsOn: ["telemetry-sdk"], repoUrl: "https://git.example.dev/northstar/event-router" },
  { kind: "Component", name: "payments-api", title: "Payments API", description: "Payment orchestration and transaction status for demo storefronts.", owner: "checkout-experience", lifecycle: "production", tags: ["typescript", "rest", "critical"], system: "commerce-platform", dependsOn: ["identity-service"], repoUrl: "https://git.example.dev/northstar/payments-api" },
  { kind: "Component", name: "telemetry-sdk", title: "Telemetry SDK", description: "Standard logging, tracing, and metrics helpers for service teams.", owner: "platform-foundations", lifecycle: "production", tags: ["typescript", "observability", "library"], system: "northstar-platform", dependsOn: [], repoUrl: "https://git.example.dev/northstar/telemetry-sdk" },
  { kind: "Component", name: "recommendation-worker", title: "Recommendation Worker", description: "An experimental ranking pipeline for the product discovery experience.", owner: "data-platform", lifecycle: "experimental", tags: ["python", "ml", "batch"], system: "commerce-platform", dependsOn: ["catalog-api", "event-router"], repoUrl: "https://git.example.dev/northstar/recommendation-worker" },
  { kind: "Component", name: "legacy-profile", title: "Legacy Profile", description: "The older customer profile service being replaced by Identity Service.", owner: "identity-access", lifecycle: "deprecated", tags: ["java", "legacy"], system: "identity-platform", dependsOn: ["identity-service"], repoUrl: "https://git.example.dev/northstar/legacy-profile" },
  { kind: "API", name: "product-catalog-api", title: "Product Catalog API", description: "REST contract for product discovery and availability.", owner: "platform-foundations", lifecycle: "production", tags: ["openapi", "rest"], system: "commerce-platform", dependsOn: ["catalog-api"], repoUrl: "" },
  { kind: "System", name: "commerce-platform", title: "Commerce Platform", description: "Customer-facing product discovery, checkout, and payment capabilities.", owner: "checkout-experience", lifecycle: "production", tags: ["domain", "customer-facing"], system: "commerce-platform", dependsOn: ["catalog-api", "checkout-web", "payments-api"], repoUrl: "" },
];

const docs = [
  { entity: "catalog-api", slug: "overview", title: "Service overview", summary: "What Catalog API does and how to get started.", order: 0, content: "# Catalog API\n\nCatalog API is the read path for Northstar product and inventory information. It serves the storefront, checkout, and internal merchandising tools.\n\n## Local development\n\nUse the shared `dev up catalog-api` workflow in the Northstar development environment. The local portal only stores this documentation metadata; it does not run development commands.\n\n## Ownership\n\nPlatform Foundations owns production readiness and the API contract." },
  { entity: "catalog-api", slug: "operations", title: "Operations", summary: "Health signals and operational expectations.", order: 1, content: "# Operations\n\n## Signals\n\n- Request latency and error rate are tracked by the platform telemetry conventions.\n- Product index freshness is measured against the catalog event stream.\n\n## Escalation\n\nContact Platform Foundations in the #team-platform-foundations channel for catalog read-path support." },
  { entity: "checkout-web", slug: "getting-started", title: "Getting started", summary: "A short guide to Checkout Web.", order: 0, content: "# Checkout Web\n\nCheckout Web is the customer-facing checkout journey.\n\n## Architecture\n\nThe web component talks to Payments API and Identity Service. Keep customer-facing error states actionable and avoid exposing internal payment details." },
  { entity: "identity-service", slug: "architecture", title: "Architecture", summary: "Identity service boundaries and dependencies.", order: 0, content: "# Identity Service\n\nIdentity Service issues and validates Northstar sessions. It owns account authentication and access policy enforcement.\n\n## Dependencies\n\nThe service publishes account lifecycle events through Event Router." },
  { entity: "event-router", slug: "runbook", title: "Runbook", summary: "Event Router operating notes.", order: 0, content: "# Event Router runbook\n\nEvent Router applies schema checks, retry limits, and dead-letter routing for domain events.\n\n## Support\n\nData Platform owns the stream contracts and replay policy." },
];

const templates = [
  { name: "node-service", title: "Node.js service", description: "Start a production-ready API component with Northstar conventions.", icon: "server", tags: ["Node.js", "API", "Backend"], preset: "node-service", parameters: ["name", "owner", "description"] },
  { name: "web-app", title: "Web application", description: "Create a catalog entry for a customer-facing web experience.", icon: "web", tags: ["React", "Web"], preset: "web-app", parameters: ["name", "owner", "description"] },
  { name: "library", title: "Shared library", description: "Register a reusable package for other teams to discover.", icon: "package", tags: ["Library", "TypeScript"], preset: "library", parameters: ["name", "owner", "description"] },
];

const checkSets = [
  { id: "owner-set", title: "Has an owner", description: "An accountable team is assigned.", status: "passing", category: "Ownership" },
  { id: "docs-set", title: "Documentation available", description: "A TechDocs page is published for this component.", status: "passing", category: "Documentation" },
  { id: "lifecycle-set", title: "Lifecycle declared", description: "Lifecycle is recorded in the catalog.", status: "passing", category: "Catalog quality" },
  { id: "on-call", title: "On-call rotation configured", description: "A service escalation path is on file.", status: "warning", category: "Operations" },
];

const definition = `openapi: 3.0.3
info:
  title: Product Catalog API
  version: 1.8.0
  description: Read-only product discovery contract for Northstar demo services.
servers:
  - url: https://api.northstar.example/catalog
paths:
  /products:
    get:
      summary: List products
      parameters:
        - in: query
          name: cursor
          schema: { type: string }
      responses:
        '200':
          description: A page of product records`;

async function seed() {
  await connectDb();
  const operations = <T extends { [key: string]: unknown }>(items: T[], key: string) =>
    items.map((item) => ({
      updateOne: {
        filter: { [key]: item[key] },
        update: { $setOnInsert: item },
        upsert: true,
      },
    }));

  await Owner.bulkWrite(operations(owners, "slug"));
  await Entity.bulkWrite(operations(entities, "name"));
  await Template.bulkWrite(operations(templates, "name"));
  await TechDoc.bulkWrite(operations(docs, "slug").map((op, index) => ({
    updateOne: {
      filter: { entity: docs[index].entity, slug: docs[index].slug },
      update: { $setOnInsert: docs[index] },
      upsert: true,
    },
  })));
  await ApiDefinition.updateOne(
    { entity: "product-catalog-api" },
    { $setOnInsert: { entity: "product-catalog-api", protocol: "REST", version: "1.8.0", visibility: "private", definition } },
    { upsert: true },
  );
  await Promise.all(entities.map((entity) =>
    Scorecard.updateOne(
      { entity: entity.name },
      { $setOnInsert: { entity: entity.name, checks: checkSets, lastReviewed: new Date("2026-10-12T10:00:00Z") } },
      { upsert: true },
    ),
  ));
  const activityItems = [
    { action: "updated API definition", entity: "product-catalog-api", detail: "Version 1.8.0 published in the catalog", category: "api" },
    { action: "published TechDocs page", entity: "catalog-api", detail: "Service overview", category: "docs" },
    { action: "reviewed scorecard", entity: "checkout-web", detail: "3 checks passing · 1 warning", category: "catalog" },
    { action: "updated service ownership", entity: "event-router", detail: "Data Platform", category: "catalog" },
    { action: "registered a new component", entity: "recommendation-worker", detail: "Lifecycle set to experimental", category: "catalog" },
  ];
  await Activity.bulkWrite(activityItems.map((item, index) => ({
    updateOne: {
      filter: { seedKey: `seed-activity-${index + 1}` },
      update: { $setOnInsert: { ...item, actor: ["Jules Kim", "Maya Chen", "Alex Morgan", "Ravi Shah", "Imani Reed"][index], seedKey: `seed-activity-${index + 1}`, createdAt: new Date(Date.now() - index * 3_600_000) } },
      upsert: true,
    },
  })));

  const counts = await Promise.all([
    Entity.countDocuments(),
    Owner.countDocuments(),
    TechDoc.countDocuments(),
    ApiDefinition.countDocuments(),
    Scorecard.countDocuments(),
    Template.countDocuments(),
    Activity.countDocuments(),
  ]);
  console.log(`Seed complete: ${counts[0]} entities, ${counts[1]} owners, ${counts[2]} docs, ${counts[3]} APIs, ${counts[4]} scorecards, ${counts[5]} templates, ${counts[6]} activity events.`);
  await (await import("mongoose")).default.disconnect();
}

seed().catch(async (error: unknown) => {
  console.error(error);
  await (await import("mongoose")).default.disconnect().catch(() => undefined);
  process.exitCode = 1;
});
