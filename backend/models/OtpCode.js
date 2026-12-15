const mongoose = require("mongoose");

const otpCodeSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        purpose: {
            type: String,
            enum: ["REGISTER", "RESET_PASSWORD"],
            required: true
        },
        codeHash: {
            type: String,
            required: true,
            select: false
        },
        codeSalt: {
            type: String,
            required: true,
            select: false
        },
        attempts: {
            type: Number,
            default: 0
        },
        maxAttempts: {
            type: Number,
            default: 5
        },
        expiresAt: {
            type: Date,
            required: true
        },
        consumedAt: {
            type: Date,
            default: null
        },
        invalidatedAt: {
            type: Date,
            default: null
        },
        actionTokenHash: {
            type: String,
            default: null,
            select: false
        },
        actionTokenExpiresAt: {
            type: Date,
            default: null
        },
        actionTokenConsumedAt: {
            type: Date,
            default: null
        },
        cleanupAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

otpCodeSchema.index({ email: 1, purpose: 1, createdAt: -1 });
otpCodeSchema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 });
otpCodeSchema.index({ actionTokenHash: 1 }, { sparse: true });

module.exports = mongoose.model("OtpCode", otpCodeSchema);
