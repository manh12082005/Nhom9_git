
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product"
                },
                name: {
                    type: String,
                    required: true
                },
                image: {
                    type: String,
                    default: ""
                },
                price: {
                    type: Number,
                    required: true
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ],
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },
        recipientName: {
            type: String,
            trim: true
        },
        recipientPhone: {
            type: String,
            trim: true
        },
        shippingAddress: {
            type: String,
            required: true,
            trim: true
        },
        customerNote: {
            type: String,
            default: "",
            trim: true,
            maxlength: 500
        },
        preferredDate: {
            type: Date,
            default: null
        },
        idempotencyKey: {
            type: String,
            trim: true,
            maxlength: 128
        },
        status: {
            type: String,
            enum: [
                "PENDING",
                "CONFIRMED",
                "SHIPPING",
                "COMPLETED",
                "CANCELLED"
            ],
            default: "PENDING"
        },
        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        cancelledAt: {
            type: Date,
            default: null
        },
        cancellationReason: {
            type: String,
            default: "",
            trim: true
        }
    },
    {
        timestamps: true
    }
);

orderSchema.index(
    { user: 1, idempotencyKey: 1 },
    {
        unique: true,
        partialFilterExpression: { idempotencyKey: { $exists: true } }
    }
);

module.exports = mongoose.model("Order", orderSchema);
