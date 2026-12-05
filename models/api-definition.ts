import mongoose, { Schema } from "mongoose";

const apiDefinitionSchema = new Schema(
  {
    entity: { type: String, required: true, lowercase: true, unique: true },
    protocol: { type: String, enum: ["REST", "GraphQL", "gRPC", "AsyncAPI"], default: "REST" },
    definition: { type: String, default: "" },
    version: { type: String, default: "1.0.0" },
    visibility: { type: String, enum: ["public", "private"], default: "private" },
  },
  { timestamps: true, collection: "api_definitions" },
);

export type ApiDefinitionRecord = {
  entity: string;
  protocol: "REST" | "GraphQL" | "gRPC" | "AsyncAPI";
  definition: string;
  version: string;
  visibility: "public" | "private";
};
const ApiDefinition = mongoose.models.ApiDefinition ?? mongoose.model("ApiDefinition", apiDefinitionSchema);
export default ApiDefinition;
