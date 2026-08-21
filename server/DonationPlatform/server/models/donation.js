const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        "clothing",
        "food",
        "books",
        "electronics",
        "toys",
        "furniture",
        "medical",
        "other",
      ],
      default: "other",
      index: true,
    },
    tags: { type: [String], default: [] },
    imageUrl: { type: String, default: "" },
    location: { type: String, required: true, trim: true, index: true },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      default: null,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed"],
      default: "pending",
      index: true,
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// Normalize tags to lowercase for easier matching
donationSchema.pre("save", function (next) {
  if (Array.isArray(this.tags)) {
    this.tags = this.tags
      .map((t) => String(t).trim().toLowerCase())
      .filter(Boolean);
  }
  next();
});

module.exports = mongoose.model("Donation", donationSchema);
