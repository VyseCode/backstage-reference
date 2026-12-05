import mongoose, { Schema } from "mongoose";

const templateSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, lowercase: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    icon: { type: String, default: "component" },
    tags: { type: [String], default: [] },
    preset: { type: String, enum: ["node-service", "web-app", "library"], required: true },
    parameters: { type: [String], default: ["name", "owner", "description"] },
  },
  { timestamps: true, collection: "templates" },
);

export type TemplateRecord = {
  name: string;
  title: string;
  description: string;
  icon: string;
  tags: string[];
  preset: "node-service" | "web-app" | "library";
  parameters: string[];
};
const Template = mongoose.models.Template ?? mongoose.model("Template", templateSchema);
export default Template;
