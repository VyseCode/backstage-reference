import mongoose, { Schema } from "mongoose";

const entitySchema = new Schema(
  {
    kind: { type: String, enum: ["Component", "API", "System", "Resource"], required: true },
    name: { type: String, required: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    owner: { type: String, required: true, lowercase: true, trim: true },
    lifecycle: { type: String, enum: ["production", "experimental", "deprecated"], default: "production" },
    tags: { type: [String], default: [] },
    system: { type: String, default: "northstar-platform" },
    dependsOn: { type: [String], default: [] },
    repoUrl: { type: String, default: "" },
    createdFrom: { type: String, default: "" },
  },
  { timestamps: true, collection: "entities" },
);
entitySchema.index({ name: 1 }, { unique: true });
entitySchema.index({ title: "text", name: "text", description: "text", tags: "text" });

export type EntityRecord = {
  _id?: unknown;
  kind: "Component" | "API" | "System" | "Resource";
  name: string;
  title: string;
  description: string;
  owner: string;
  lifecycle: "production" | "experimental" | "deprecated";
  tags: string[];
  system: string;
  dependsOn: string[];
  repoUrl: string;
  createdFrom?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

const Entity = mongoose.models.Entity ?? mongoose.model("Entity", entitySchema);
export default Entity;
