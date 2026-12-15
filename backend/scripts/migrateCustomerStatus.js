require("../config/loadEnv");

const mongoose = require("mongoose");
const User = require("../models/User");

const migrateCustomerStatus = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required to migrate customer status.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    const result = await User.updateMany(
        { role: "CUSTOMER", status: { $exists: false } },
        { $set: { status: "ACTIVE" } }
    );

    console.log(`Customer status backfill complete. Updated ${result.modifiedCount} document(s).`);
};

migrateCustomerStatus()
    .catch((error) => {
        console.error("Customer status migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
