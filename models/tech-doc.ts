import mongoose, { Schema } from "mongoose";

const techDocSchema = new Schema(
  {
    entity: { type: String, required: true, lowercase: true },
    slug: { type: String, required: true, lowercase: true },
    title: { type: String, required: true },
    summary: { type: String, default: "" },
    content: { type: String, default: "" },
    order: { type: Number, default: 0 },
    updatedBy: { type: String, default: "platform-bot" },
  },
  { timestamps: true, collection: "techdocs" },
);
techDocSchema.index({ entity: 1, slug: 1 }, { unique: true });

export type TechDocRecord = {
  entity: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  order: number;
  updatedBy?: string;
};
const TechDoc = mongoose.models.TechDoc ?? mongoose.model("TechDoc", techDocSchema);
export default TechDoc;
