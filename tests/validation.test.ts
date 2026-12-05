import { describe, expect, it } from "vitest";
import {
  apiDefinitionSchema,
  entityCreateSchema,
  entityUpdateSchema,
  templateCreateSchema,
} from "../lib/validation";

describe("catalog input validation", () => {
  it("accepts a safe component record and applies defaults", () => {
    const result = entityCreateSchema.parse({
      name: "order-worker",
      title: "Order Worker",
      owner: "platform-foundations",
    });
    expect(result.kind).toBe("Component");
    expect(result.lifecycle).toBe("experimental");
    expect(result.repoUrl).toBe("");
  });

  it("rejects unsafe catalog names and owner references", () => {
    expect(entityCreateSchema.safeParse({
      name: "../run-this",
      title: "Invalid",
      owner: "platform-foundations",
    }).success).toBe(false);
    expect(entityCreateSchema.safeParse({
      name: "valid-service",
      title: "Invalid owner",
      owner: "platform foundations",
    }).success).toBe(false);
  });

  it("requires a non-empty partial update", () => {
    expect(entityUpdateSchema.safeParse({}).success).toBe(false);
    expect(entityUpdateSchema.safeParse({ lifecycle: "production" }).success).toBe(true);
  });

  it("bounds API definition size and template tags", () => {
    expect(apiDefinitionSchema.safeParse({
      protocol: "REST",
      definition: "openapi: 3.0.3",
      version: "1.0.0",
      visibility: "private",
    }).success).toBe(true);
    expect(templateCreateSchema.safeParse({
      name: "new-component",
      title: "New Component",
      owner: "developer-experience",
      tags: Array.from({ length: 14 }, (_, index) => `tag-${index}`),
    }).success).toBe(false);
  });
});
