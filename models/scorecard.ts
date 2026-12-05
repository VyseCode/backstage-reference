import mongoose, { Schema } from "mongoose";

const scorecardSchema = new Schema(
  {
    entity: { type: String, required: true, lowercase: true, unique: true },
    checks: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            title: { type: String, required: true },
            description: { type: String, default: "" },
            status: { type: String, enum: ["passing", "warning", "failing"], default: "passing" },
            category: { type: String, default: "Best practices" },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    lastReviewed: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "scorecards" },
);

const Scorecard = mongoose.models.Scorecard ?? mongoose.model("Scorecard", scorecardSchema);
export default Scorecard;
