const mongoose = require("mongoose");

const customFlowerRequestItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },
        productName: {
            type: String,
            required: true,
            trim: true
        },
        productImage: {
            type: String,
            default: ""
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Số lượng hoa phải là số nguyên dương."
            }
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const customFlowerRequestSchema = new mongoose.Schema(
    {
        requestCode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            maxlength: 32
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        recipientName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },
        recipientPhone: {
            type: String,
            required: true,
            trim: true,
            minlength: 8,
            maxlength: 30
        },
        shippingAddress: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 300
        },
        items: {
            type: [customFlowerRequestItemSchema],
            required: true,
            validate: {
                validator: (items) => Array.isArray(items) && items.length > 0,
                message: "Yêu cầu phải có ít nhất một loại hoa."
            }
        },
        subtotal: {
            type: Number,
            min: 0
        },
        serviceFee: {
            type: Number,
            min: 0
        },
        totalAmount: {
            type: Number,
            min: 0
        },
        note: {
            type: String,
            default: "",
            trim: true
        },
        referenceImages: {
            type: [String],
            default: []
        },
        preferredDate: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED", "REJECTED", "CANCELLED"],
            default: "PENDING",
            index: true
        },
        rejectionReason: {
            type: String,
            default: "",
            trim: true
        }
    },
    { timestamps: true }
);

customFlowerRequestSchema.index({ customer: 1, createdAt: -1 });
customFlowerRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("CustomFlowerRequest", customFlowerRequestSchema);
