const User = require("../models/User");

const MIN_NAME_CHARS = 2;
const MAX_NAME_CHARS = 100;
const MIN_PHONE_CHARS = 8;
const MAX_PHONE_CHARS = 30;
const MIN_ADDRESS_CHARS = 5;
const MAX_ADDRESS_CHARS = 300;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

const PROFILE_SELECT =
    "_id fullName email phone address role createdAt password +googleId";

class AccountServiceError extends Error {
    constructor(statusCode, code, message, errors) {
        super(message);
        this.name = "AccountServiceError";
        this.statusCode = statusCode;
        this.code = code;
        this.errors = errors;
    }
}

const toProfileDto = (user) => ({
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || "",
    address: user.address || "",
    role: user.role,
    createdAt: user.createdAt,
    hasPassword: Boolean(user.password),
    hasGoogleLinked: Boolean(user.googleId)
});

const validateProfilePayload = (payload) => {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new AccountServiceError(
            400,
            "VALIDATION_ERROR",
            "Thông tin tài khoản không hợp lệ."
        );
    }

    const errors = {};
    const trimmedFullName =
        typeof payload.fullName === "string" ? payload.fullName.trim() : "";
    const fullNameChars = Array.from(trimmedFullName).length;
    if (fullNameChars < MIN_NAME_CHARS || fullNameChars > MAX_NAME_CHARS) {
        errors.fullName = "Họ và tên phải có từ 2 đến 100 ký tự.";
    }

    let normalizedPhone;
    if (payload.phone !== undefined) {
        if (typeof payload.phone !== "string") {
            errors.phone = "Số điện thoại không hợp lệ.";
        } else {
            normalizedPhone = payload.phone.trim();
            const phoneChars = Array.from(normalizedPhone).length;
            if (
                phoneChars > 0 &&
                (phoneChars < MIN_PHONE_CHARS || phoneChars > MAX_PHONE_CHARS)
            ) {
                errors.phone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
            }
        }
    }

    let normalizedAddress;
    if (payload.address !== undefined) {
        if (typeof payload.address !== "string") {
            errors.address = "Địa chỉ giao hàng không hợp lệ.";
        } else {
            normalizedAddress = payload.address.trim();
            const addressChars = Array.from(normalizedAddress).length;
            if (
                addressChars > 0 &&
                (addressChars < MIN_ADDRESS_CHARS ||
                    addressChars > MAX_ADDRESS_CHARS)
            ) {
                errors.address = "Địa chỉ giao hàng phải có từ 5 đến 300 ký tự.";
            }
        }
    }

    if (Object.keys(errors).length > 0) {
        throw new AccountServiceError(
            400,
            "VALIDATION_ERROR",
            "Thông tin tài khoản không hợp lệ.",
            errors
        );
    }

    return {
        fullName: trimmedFullName,
        phone: normalizedPhone,
        address: normalizedAddress
    };
};

const getCustomerProfile = async (userId, deps = {}) => {
    const UserModel = deps.UserModel || User;
    const user = await UserModel.findById(userId).select(PROFILE_SELECT);

    if (!user) {
        throw new AccountServiceError(
            401,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
        );
    }

    return toProfileDto(user);
};

const updateCustomerProfile = async (userId, payload, deps = {}) => {
    const validated = validateProfilePayload(payload);
    const UserModel = deps.UserModel || User;
    const user = await UserModel.findById(userId).select(PROFILE_SELECT);

    if (!user) {
        throw new AccountServiceError(
            401,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
        );
    }

    user.fullName = validated.fullName;
    if (validated.phone !== undefined) {
        user.phone = validated.phone;
    }
    if (validated.address !== undefined) {
        user.address = validated.address;
    }

    await user.save();
    return toProfileDto(user);
};

const changeCustomerPassword = async (
    userId,
    { currentPassword, newPassword } = {},
    deps = {}
) => {
    const UserModel = deps.UserModel || User;
    const user = await UserModel.findById(userId).select("+googleId");

    if (!user) {
        throw new AccountServiceError(
            401,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
        );
    }

    if (!user.password) {
        throw new AccountServiceError(
            400,
            "PASSWORD_NOT_SET",
            "Tài khoản Google chưa thiết lập mật khẩu. Vui lòng tiếp tục đăng nhập bằng Google."
        );
    }

    const errors = {};
    if (typeof currentPassword !== "string" || currentPassword.length === 0) {
        errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
    }

    if (typeof newPassword !== "string" || newPassword.length === 0) {
        errors.newPassword = "Vui lòng nhập mật khẩu mới.";
    } else {
        const charLength = Array.from(newPassword).length;
        const byteLength = Buffer.byteLength(newPassword, "utf8");
        if (
            charLength < MIN_PASSWORD_CHARS ||
            charLength > MAX_PASSWORD_CHARS ||
            byteLength > MAX_PASSWORD_BYTES
        ) {
            errors.newPassword =
                "Mật khẩu mới phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8.";
        }
    }

    if (Object.keys(errors).length > 0) {
        throw new AccountServiceError(
            400,
            "VALIDATION_ERROR",
            "Thông tin đổi mật khẩu không hợp lệ.",
            errors
        );
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
        throw new AccountServiceError(
            401,
            "INVALID_CREDENTIALS",
            "Mật khẩu hiện tại không đúng."
        );
    }

    if (newPassword === currentPassword) {
        throw new AccountServiceError(
            400,
            "VALIDATION_ERROR",
            "Mật khẩu mới phải khác mật khẩu hiện tại.",
            {
                newPassword: "Mật khẩu mới phải khác mật khẩu hiện tại."
            }
        );
    }

    user.password = newPassword;
    await user.save();
};

module.exports = {
    AccountServiceError,
    getCustomerProfile,
    updateCustomerProfile,
    changeCustomerPassword
};
