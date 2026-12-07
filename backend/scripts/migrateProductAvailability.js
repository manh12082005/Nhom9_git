require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");

const migrateProductAvailability = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required to migrate product availability.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    const result = await Product.updateMany(
        { availability: { $exists: false } },
        { $set: { availability: "AVAILABLE" } }
    );

    console.log(`Product availability backfill complete. Updated ${result.modifiedCount} document(s).`);
};

migrateProductAvailability()
    .catch((error) => {
        console.error("Product availability migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
