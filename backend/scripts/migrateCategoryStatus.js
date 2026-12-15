require("../config/loadEnv");

const mongoose = require("mongoose");
const Category = require("../models/Category");

const migrateCategoryStatus = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required to migrate category status.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const [backfilled, normalizedActive, normalizedInactive] = await Promise.all([
        Category.updateMany(
            { status: { $exists: false } },
            { $set: { status: "Active" } }
        ),
        Category.updateMany(
            { status: "ACTIVE" },
            { $set: { status: "Active" } }
        ),
        Category.updateMany(
            { status: "INACTIVE" },
            { $set: { status: "Inactive" } }
        )
    ]);

    const totalUpdated =
        backfilled.modifiedCount +
        normalizedActive.modifiedCount +
        normalizedInactive.modifiedCount;

    console.log(
        `Category status migration complete. Updated ${totalUpdated} document(s).`
    );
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
