import { z } from "zod";

const slug = z.string().trim().min(2).max(56).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase, URL-safe name.");
const ownerRef = z.string().trim().min(2).max(56).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const entityCreateSchema = z.object({
  kind: z.enum(["Component", "API", "System", "Resource"]).default("Component"),
  name: slug,
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
  owner: ownerRef,
  lifecycle: z.enum(["production", "experimental", "deprecated"]).default("experimental"),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  system: slug.default("northstar-platform"),
  dependsOn: z.array(slug).max(20).default([]),
  repoUrl: z.string().trim().max(240).default(""),
  createdFrom: z.string().max(56).optional(),
});

export const entityUpdateSchema = z.object({
  kind: z.enum(["Component", "API", "System", "Resource"]).optional(),
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  owner: ownerRef.optional(),
  lifecycle: z.enum(["production", "experimental", "deprecated"]).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).optional(),
  system: slug.optional(),
  dependsOn: z.array(slug).max(20).optional(),
  repoUrl: z.string().trim().max(240).optional(),
}).refine(
  (value) => Object.values(value).some((field) => field !== undefined),
  "Provide at least one field to update.",
);

export const apiDefinitionSchema = z.object({
  protocol: z.enum(["REST", "GraphQL", "gRPC", "AsyncAPI"]),
  definition: z.string().max(40000),
  version: z.string().trim().min(1).max(32),
  visibility: z.enum(["public", "private"]),
});

export const techDocSchema = z.object({
  title: z.string().trim().min(2).max(100),
  summary: z.string().trim().max(250).default(""),
  content: z.string().min(1).max(20000),
});

export const templateCreateSchema = z.object({
  name: slug,
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default("Created from a safe, local template preview."),
  owner: ownerRef,
  lifecycle: z.enum(["production", "experimental", "deprecated"]).default("experimental"),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
});

export type EntityCreateInput = z.infer<typeof entityCreateSchema>;
