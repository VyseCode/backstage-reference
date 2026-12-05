import assert from "node:assert/strict";
import mongoose from "mongoose";
import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_URL ?? "http://127.0.0.1:4047";
const smokeId = Date.now().toString(36);
const catalogSmokeName = `browser-smoke-${smokeId}`;
const templateSmokeName = `template-smoke-${smokeId}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
const createdNames = [catalogSmokeName, templateSmokeName];

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  const search = page.getByRole("textbox", { name: "Search catalog" });
  await search.fill("catalog-api");
  await page.getByRole("row").filter({ hasText: "Catalog API" }).waitFor();
  await search.fill("");
  await page.getByRole("row").filter({ hasText: "Catalog API" }).click();
  await page.getByRole("heading", { name: "Catalog API" }).waitFor();

  await page.getByRole("tab", { name: /TechDocs/ }).click();
  await page.getByText("Service overview", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Add page" }).click();
  await page.getByLabel("Page title").fill("Browser Smoke Notes");
  await page.getByLabel("Summary").fill("Temporary browser verification page");
  await page.getByLabel("Markdown content").fill("# Smoke page\n\nPersistence check from Playwright.");
  await page.getByRole("button", { name: "Save page" }).click();
  await page.getByText("Browser Smoke Notes", { exact: true }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  await page.getByRole("button", { name: "Dependency graph" }).click();
  await page.getByRole("heading", { name: "Dependency graph" }).waitFor();
  await page.getByText("Graph legend", { exact: true }).waitFor();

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
  await page.getByRole("button", { name: "Catalog" }).click();
  await page.getByRole("row").filter({ hasText: templateSmokeName }).waitFor();
  await page.getByRole("row").filter({ hasText: templateSmokeName }).click();
  await page.getByRole("heading", { name: "Browser Template Smoke" }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

  await page.getByRole("button", { name: "Catalog" }).click();
  await page.getByRole("button", { name: "Register entity" }).click();
  await page.getByLabel("Entity name").fill(catalogSmokeName);
  await page.getByLabel("Display name").fill("Browser CRUD Smoke");
  await page.getByLabel("Owner team").selectOption("developer-experience");
  await page.getByRole("button", { name: "Register entity", exact: true }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke" }).waitFor();
  await page.getByRole("button", { name: "Edit metadata" }).click();
  await page.getByLabel("Display name").fill("Browser CRUD Smoke Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke Updated" }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();
  await page.getByRole("button", { name: "Catalog" }).click();
  await page.getByRole("textbox", { name: "Search catalog" }).fill(catalogSmokeName);
  await page.getByRole("row").filter({ hasText: catalogSmokeName }).waitFor();
  await page.getByRole("row").filter({ hasText: catalogSmokeName }).click();
  await page.getByRole("heading", { name: "Browser CRUD Smoke Updated" }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("heading", { name: "Software catalog" }).waitFor();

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
    ]);
  }
  await mongoose.disconnect();
}
