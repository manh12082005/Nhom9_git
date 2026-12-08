const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Hash giả cố định (cost 10) để giữ thời gian phản hồi tương đương khi user không có mật khẩu
const DUMMY_BCRYPT_HASH =
    "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: function () {
                return !this.googleId;
            },
            minlength: 6
        },
        googleId: {
            type: String,
            select: false
        },
        emailVerified: {
            type: Boolean,
            default: false
        },
        phone: {
            type: String,
            default: ""
        },
        address: {
            type: String,
            default: ""
        },
        role: {
            type: String,
            enum: ["CUSTOMER", "ADMIN"],
            default: "CUSTOMER"
        },
        status: {
            type: String,
            enum: ["ACTIVE", "INACTIVE"],
            default: "ACTIVE",
            index: true
        }
    },
    {
        timestamps: true
    }
);

userSchema.index(
    { googleId: 1 },
    {
        unique: true,
        partialFilterExpression: { googleId: { $type: "string" } }
    }
);

// Mã hóa mật khẩu trước khi lưu
userSchema.pre("save", async function () {
    if (!this.isModified("password") || !this.password) {
        return;
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Kiểm tra mật khẩu khi đăng nhập (luôn chạy bcrypt.compare để tránh timing side-channel)
userSchema.methods.comparePassword = async function (candidatePassword) {
    if (typeof candidatePassword !== "string" || !this.password) {
        await bcrypt.compare(
            typeof candidatePassword === "string" ? candidatePassword : "",
            DUMMY_BCRYPT_HASH
        );
        return false;
    }

    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
