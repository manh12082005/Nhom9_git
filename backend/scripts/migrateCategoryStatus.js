require("dotenv").config();

const mongoose = require("mongoose");
const Category = require("../models/Category");

const migrateCategoryStatus = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required to migrate category status.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    const result = await Category.updateMany(
        { status: { $exists: false } },
        { $set: { status: "ACTIVE" } }
    );

    console.log(`Category status backfill complete. Updated ${result.modifiedCount} document(s).`);
};

migrateCategoryStatus()
    .catch((error) => {
        console.error("Category status migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
