const mongoose = require("mongoose");

const aiUsageCounterSchema = new mongoose.Schema(
    {
        bucketKey: { type: String, required: true, unique: true },
        requests: { type: Number, default: 0, min: 0 },
        estimatedTokens: { type: Number, default: 0, min: 0 },
        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

aiUsageCounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("AiUsageCounter", aiUsageCounterSchema);
