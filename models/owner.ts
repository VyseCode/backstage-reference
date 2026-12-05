import mongoose, { Schema } from "mongoose";

const ownerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, unique: true },
    email: { type: String, default: "" },
    avatar: { type: String, default: "" },
    kind: { type: String, enum: ["team", "person"], default: "team" },
    description: { type: String, default: "" },
    members: { type: [String], default: [] },
  },
  { timestamps: true, collection: "owners" },
);

export type OwnerRecord = {
  name: string;
  slug: string;
  email?: string;
  avatar?: string;
  kind: "team" | "person";
  description?: string;
  members?: string[];
};
const Owner = mongoose.models.Owner ?? mongoose.model("Owner", ownerSchema);
export default Owner;
