import mongoose, { Schema } from "mongoose";

const activitySchema = new Schema(
  {
    seedKey: { type: String, default: undefined, unique: true, sparse: true },
    actor: { type: String, default: "platform-bot" },
    action: { type: String, required: true },
    entity: { type: String, default: "" },
    detail: { type: String, default: "" },
    category: { type: String, enum: ["catalog", "docs", "template", "api"], default: "catalog" },
  },
  { timestamps: true, collection: "activity" },
);

const Activity = mongoose.models.Activity ?? mongoose.model("Activity", activitySchema);
export default Activity;
