require("../config/loadEnv");

const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

const ensureCategory = async (name, parentCategory = null, legacyName = null) => {
    if (legacyName) {
        const legacyCategory = await Category.findOne({ name: legacyName });
        if (legacyCategory) {
            const existingCategory = await Category.findOne({ name });
            if (existingCategory && !existingCategory._id.equals(legacyCategory._id)) {
                await Product.updateMany(
                    { category: legacyCategory._id },
                    { $set: { category: existingCategory._id } }
                );
                await Category.deleteOne({ _id: legacyCategory._id });
                existingCategory.parentCategory = parentCategory;
                await existingCategory.save();
                return existingCategory;
            }

            legacyCategory.name = name;
            legacyCategory.parentCategory = parentCategory;
            await legacyCategory.save();
            return legacyCategory;
        }
    }

    return Category.findOneAndUpdate(
        { name },
        { $set: { parentCategory } },
        { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );
};

const migrateCategories = async () => {
    await mongoose.connect(process.env.MONGODB_URI);

    const finishedFlowers = await ensureCategory("Hoa thành phẩm");
    const eventFlowers = await ensureCategory("Hoa sự kiện");

    await ensureCategory("Hoa thả bình", null);

    await Promise.all([
        ensureCategory("Lẵng hoa", finishedFlowers._id),
        ensureCategory("Kệ hoa", finishedFlowers._id),
        ensureCategory("Giỏ hoa", finishedFlowers._id),
        ensureCategory("Bó hoa", finishedFlowers._id, "Love Flowers"),
        ensureCategory("Sinh nhật", eventFlowers._id, "Birthday Flowers"),
        ensureCategory("Khai trương", eventFlowers._id, "Opening Flowers"),
        ensureCategory("Chúc mừng", eventFlowers._id, "Congratulations Flowers"),
        ensureCategory("Lễ Tết", eventFlowers._id),
        ensureCategory("Valentine", eventFlowers._id),
        ensureCategory("20/11", eventFlowers._id)
    ]);

    console.log("Category hierarchy migrated; existing product category IDs were preserved.");
};

migrateCategories()
    .catch((error) => {
        console.error("Category migration failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
