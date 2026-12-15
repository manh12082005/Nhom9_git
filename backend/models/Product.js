
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        productType: {
            type: String,
            enum: ["INDIVIDUAL_FLOWER", "READY_MADE_BOUQUET"],
            default: "READY_MADE_BOUQUET",
            index: true
        },
        isFeatured: {
            type: Boolean,
            default: false,
            index: true
        },
        image: {
            type: String,
            default: ""
        },
        stock: {
            type: Number,
            default: 0,
            min: 0
        },
        status: {
            type: String,
            enum: ["Available", "Unavailable"],
            default: "Available"
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true
        },
        availability: {
            type: String,
            enum: ["AVAILABLE", "UNAVAILABLE"],
            default: "AVAILABLE",
            index: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Product", productSchema);
