require("../config/loadEnv");

const mongoose = require("mongoose");
const Product = require("../models/Product");

const migrateProductAvailability = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required to migrate product availability.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const [backfilled, syncedAvailable, syncedUnavailable] = await Promise.all([
        Product.updateMany(
            { availability: { $exists: false } },
            { $set: { availability: "AVAILABLE", status: "Available" } }
        ),
        Product.updateMany(
            { availability: "AVAILABLE", status: { $ne: "Available" } },
            { $set: { status: "Available" } }
        ),
        Product.updateMany(
            { availability: "UNAVAILABLE", status: { $ne: "Unavailable" } },
            { $set: { status: "Unavailable" } }
        )
    ]);

    const totalUpdated =
        backfilled.modifiedCount +
        syncedAvailable.modifiedCount +
        syncedUnavailable.modifiedCount;

    console.log(
        `Product availability migration complete. Updated ${totalUpdated} document(s).`
    );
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
