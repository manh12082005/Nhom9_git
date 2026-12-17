const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
    {
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },
        sequence: { type: Number, required: true, min: 1 },
        role: { type: String, enum: ["USER", "ASSISTANT"], required: true },
        content: { type: String, required: true, maxlength: 8000 },
        recommendationProductIds: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
            default: []
        },
        clientMessageId: { type: String, default: null, maxlength: 80 },
        replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "ChatMessage", default: null },
        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

chatMessageSchema.index({ conversation: 1, sequence: 1 }, { unique: true });
chatMessageSchema.index({ conversation: 1, createdAt: -1 });
chatMessageSchema.index(
    { conversation: 1, clientMessageId: 1 },
    {
        unique: true,
        partialFilterExpression: { clientMessageId: { $type: "string" } }
    }
);
chatMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
