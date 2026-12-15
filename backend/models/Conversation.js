const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
    {
        guestSessionHash: { type: String, required: true, select: false },
        status: { type: String, enum: ["ACTIVE", "ARCHIVED"], default: "ACTIVE" },
        messageCount: { type: Number, default: 0, min: 0 },
        lastMessageAt: { type: Date, default: Date.now, index: true },
        expiresAt: { type: Date, required: true },
        generationLockToken: { type: String, default: null, select: false },
        generationLockUntil: { type: Date, default: null, select: false }
    },
    { timestamps: true }
);

conversationSchema.index({ guestSessionHash: 1, updatedAt: -1 });
conversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Conversation", conversationSchema);
