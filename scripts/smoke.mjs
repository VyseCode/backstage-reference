import assert from "node:assert/strict";
import mongoose from "mongoose";
import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_URL ?? "http://127.0.0.1:4047";
const smokeId = Date.now().toString(36);
const catalogSmokeName = `browser-smoke-${smokeId}`;
const templateSmokeName = `template-smoke-${smokeId}`;
const smokeApiVersion = `smoke-${smokeId}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
const createdNames = [catalogSmokeName, templateSmokeName];
let apiOriginal = null;

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();
  apiOriginal = await page.evaluate(async () => {
    const response = await fetch("/api/entities/product-catalog-api/api-definition", { cache: "no-store" });
    const result = await response.json();
    return {
      protocol: result.definition.protocol,
      definition: result.definition.definition,
      version: result.definition.version,
      visibility: result.definition.visibility,
    };
  });
  assert.ok(apiOriginal.version);

  const search = page.getByRole("textbox", { name: "Search catalog" });
  await search.fill("catalog-api");
  const catalogApiRow = page.getByRole("row").filter({ hasText: /component · catalog-api/ });
  await catalogApiRow.waitFor();
  await search.fill("");
  await catalogApiRow.click();
  await page.getByRole("heading", { name: "Catalog API" }).waitFor();

  await page.getByRole("tab", { name: /TechDocs/ }).click();
  await page.getByRole("heading", { name: "Service overview" }).waitFor();
  await page.getByRole("button", { name: "Add page" }).click();
  await page.getByLabel("Page title").fill("Browser Smoke Notes");
  await page.getByLabel("Summary").fill("Temporary browser verification page");
  await page.getByLabel("Markdown content").fill("# Smoke page\n\nPersistence check from Playwright.");
  await page.getByRole("button", { name: "Save page" }).click();
  await page.getByRole("heading", { name: "Browser Smoke Notes" }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  await page.getByRole("button", { name: "Dependency graph" }).click();
  await page.getByRole("heading", { name: "Dependency graph" }).waitFor();
  await page.getByText("Graph legend", { exact: true }).waitFor();

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: /^APIs/ }).click();
  await page.getByRole("heading", { name: "API catalog" }).waitFor();
  await page.getByRole("main").getByRole("button").filter({ hasText: "Product Catalog API" }).click();
  await page.getByRole("heading", { name: "Product Catalog API" }).waitFor();
  await page.getByRole("tab", { name: "Definition" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Version").fill(smokeApiVersion);
  await page.getByLabel("Definition text").fill(`${apiOriginal.definition}\n# Browser smoke persistence check`);
  await page.getByRole("button", { name: "Save definition" }).click();
  await page.reload({ waitUntil: "networkidle" });
  const persistedApi = await page.evaluate(async () => {
    const response = await fetch("/api/entities/product-catalog-api/api-definition", { cache: "no-store" });
    const result = await response.json();
    return result.definition;
  });
  assert.equal(persistedApi.version, smokeApiVersion);
  assert.match(persistedApi.definition, /Browser smoke persistence check/);

  await page.getByRole("button", { name: "Templates" }).click();
  await page.getByRole("heading", { name: "Create a component" }).waitFor();
  await page.getByRole("button", { name: /Choose template/ }).first().click();
  await page.getByLabel("Component name").fill(templateSmokeName);
  await page.getByLabel("Display title").fill("Browser Template Smoke");
  await page.getByLabel("Description").fill("Temporary template persistence verification.");
  await page.getByRole("button", { name: "Preview scaffold" }).click();
  await page.getByText("Template preview", { exact: true }).waitFor();
  await page.getByText("catalog-info.yaml", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Create local catalog entry" }).click();
  await page.getByRole("heading", { name: "Browser Template Smoke" }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: /^Catalog/ }).click();
  await page.getByRole("row").filter({ hasText: templateSmokeName }).waitFor();
  await page.getByRole("row").filter({ hasText: templateSmokeName }).click();
  await page.getByRole("heading", { name: "Browser Template Smoke" }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: /^Catalog/ }).click();
  await page.getByRole("button", { name: "Register entity" }).click();
  await page.getByLabel("Entity name").fill(catalogSmokeName);
  await page.getByLabel("Display name").fill("Browser CRUD Smoke");
  await page.getByLabel("Owner team").selectOption("developer-experience");
  await page.getByRole("dialog", { name: "Register a catalog entity" }).getByRole("button", { name: "Register entity", exact: true }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke" }).waitFor();
  await page.getByRole("button", { name: "Edit metadata" }).click();
  await page.getByLabel("Display name").fill("Browser CRUD Smoke Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke Updated" }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: /^Catalog/ }).click();
  await page.getByRole("textbox", { name: "Search catalog" }).fill(catalogSmokeName);
  await page.getByRole("row").filter({ hasText: catalogSmokeName }).waitFor();
  await page.getByRole("row").filter({ hasText: catalogSmokeName }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke Updated" }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.locator(".mobile-overlay.visible").waitFor();
  await page.waitForFunction(() => Math.abs(document.querySelector(".sidebar")?.getBoundingClientRect().left ?? -999) < 1);
  const sidebarLeft = await page.locator(".sidebar").evaluate((element) => element.getBoundingClientRect().left);
  assert.ok(Math.abs(sidebarLeft) < 1, "mobile navigation should slide into view");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: /^Catalog/ }).click();

  const persisted = await page.evaluate(async () => {
    const response = await fetch("/api/bootstrap", { cache: "no-store" });
    const data = await response.json();
    return {
      entities: data.entities.length,
      docs: data.docs.length,
      templates: data.templates.length,
      templateStillPresent: data.entities.some((entity) => entity.name.startsWith("template-smoke-")),
      crudStillPresent: data.entities.some((entity) => entity.name.startsWith("browser-smoke-")),
    };
  });
  assert.equal(persisted.templateStillPresent, false);
  assert.equal(persisted.crudStillPresent, false);
  console.log(`Browser smoke passed: catalog search/CRUD, entity detail + TechDocs persistence, dependency graph, template preview + catalog persistence. Final counts: ${persisted.entities} entities, ${persisted.docs} docs, ${persisted.templates} templates.`);
} finally {
  await browser.close();
  const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/backstage_ref";
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (db) {
    await Promise.all([
      db.collection("entities").deleteMany({ name: { $in: createdNames } }),
      db.collection("scorecards").deleteMany({ entity: { $in: createdNames } }),
      db.collection("techdocs").deleteMany({ $or: [{ entity: "catalog-api", slug: "browser-smoke-notes" }, { entity: { $in: createdNames } }] }),
      db.collection("api_definitions").deleteMany({ entity: { $in: createdNames } }),
      db.collection("activity").deleteMany({ entity: { $in: createdNames } }),
      db.collection("activity").deleteMany({ entity: "catalog-api", action: "updated TechDocs page", detail: "Browser Smoke Notes" }),
      db.collection("activity").deleteMany({ entity: "product-catalog-api", action: "edited API definition", detail: `Saved REST ${smokeApiVersion}` }),
    ]);
    if (apiOriginal) await db.collection("api_definitions").updateOne({ entity: "product-catalog-api" }, { $set: apiOriginal });
  }
  await mongoose.disconnect();
}
