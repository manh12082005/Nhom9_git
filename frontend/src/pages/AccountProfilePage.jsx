import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  changeAccountPassword,
  fetchAccountProfile,
  updateAccountProfile,
} from "../services/accountService";
import "./AccountProfilePage.css";

const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function formatMemberSince(isoDate) {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `Thành viên từ ${month}/${date.getFullYear()}`;
}

function validateProfileValues(values) {
  const errors = {};
  const trimmedName = values.fullName.trim();
  const nameChars = Array.from(trimmedName).length;
  if (nameChars < 2 || nameChars > 100) {
    errors.fullName = "Họ và tên phải có từ 2 đến 100 ký tự.";
  }

  const trimmedPhone = values.phone.trim();
  const phoneChars = Array.from(trimmedPhone).length;
  if (phoneChars > 0 && (phoneChars < 8 || phoneChars > 30)) {
    errors.phone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
  }

  const trimmedAddress = values.address.trim();
  const addressChars = Array.from(trimmedAddress).length;
  if (addressChars > 0 && (addressChars < 5 || addressChars > 300)) {
    errors.address = "Địa chỉ giao hàng phải có từ 5 đến 300 ký tự.";
  }

  return errors;
}

function validatePasswordValues(values) {
  const errors = {};
  if (!values.currentPassword) {
    errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
  }

  if (!values.newPassword) {
    errors.newPassword = "Vui lòng nhập mật khẩu mới.";
  } else {
    const charLength = Array.from(values.newPassword).length;
    const byteLength = getUtf8ByteLength(values.newPassword);
    if (
      charLength < MIN_PASSWORD_CHARS ||
      charLength > MAX_PASSWORD_CHARS ||
      byteLength > MAX_PASSWORD_BYTES
    ) {
      errors.newPassword =
        "Mật khẩu mới phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8.";
    } else if (values.newPassword === values.currentPassword) {
      errors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    }
  }

  if (!values.confirmNewPassword) {
    errors.confirmNewPassword = "Vui lòng xác nhận mật khẩu mới.";
  } else if (values.confirmNewPassword !== values.newPassword) {
    errors.confirmNewPassword = "Mật khẩu xác nhận không khớp.";
  }

  return errors;
}

function getSignInMethodLabel(profile) {
  if (!profile) return "";
  if (profile.hasPassword && profile.hasGoogleLinked) {
    return "Email & mật khẩu · Đã liên kết Google";
  }
  if (profile.hasGoogleLinked) {
    return "Đăng nhập bằng Google";
  }
  return "Email & mật khẩu";
}

export default function AccountProfilePage() {
  const navigate = useNavigate();
  const { logout, updateUser } = useAuth();

  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState(null);
  const [loadStatus, setLoadStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");

  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    address: "",
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: "", message: "" });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordStatus, setPasswordStatus] = useState({ type: "", message: "" });
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const applyLoadedProfile = useCallback((loadedUser) => {
    setProfile(loadedUser);
    setProfileForm({
      fullName: loadedUser?.fullName || "",
      phone: loadedUser?.phone || "",
      address: loadedUser?.address || "",
    });
  }, []);

  useEffect(() => {
    let active = true;

    fetchAccountProfile()
      .then((data) => {
        if (!active) return;
        applyLoadedProfile(data.user);
        setLoadStatus("loaded");
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error?.response?.data?.message ||
            "Không thể tải thông tin tài khoản. Vui lòng thử lại."
        );
        setLoadStatus("error");
      });

    return () => {
      active = false;
    };
  }, [applyLoadedProfile]);

  const handleRetryLoad = async () => {
    setLoadStatus("loading");
    setLoadError("");
    try {
      const data = await fetchAccountProfile();
      applyLoadedProfile(data.user);
      setLoadStatus("loaded");
    } catch (error) {
      setLoadError(
        error?.response?.data?.message ||
          "Không thể tải thông tin tài khoản. Vui lòng thử lại."
      );
      setLoadStatus("error");
    }
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    if (profileErrors[name]) {
      setProfileErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (profileStatus.message) {
      setProfileStatus({ type: "", message: "" });
    }
  };

  const isProfileDirty =
    Boolean(profile) &&
    (profileForm.fullName.trim() !== (profile.fullName || "") ||
      profileForm.phone.trim() !== (profile.phone || "") ||
      profileForm.address.trim() !== (profile.address || ""));

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (isSavingProfile || !isProfileDirty) return;

    const validationErrors = validateProfileValues(profileForm);
    if (Object.keys(validationErrors).length > 0) {
      setProfileErrors(validationErrors);
      setProfileStatus({
        type: "error",
        message: "Vui lòng kiểm tra lại thông tin tài khoản.",
      });
      return;
    }

    setIsSavingProfile(true);
    setProfileErrors({});
    setProfileStatus({ type: "", message: "" });

    try {
      const data = await updateAccountProfile({
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
      });
      applyLoadedProfile(data.user);
      if (updateUser) {
        updateUser({
          fullName: data.user.fullName,
          email: data.user.email,
          role: data.user.role,
        });
      }
      setProfileStatus({
        type: "success",
        message: data.message || "Đã cập nhật thông tin tài khoản.",
      });
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setProfileErrors(responseData.errors);
      }
      setProfileStatus({
        type: "error",
        message:
          responseData?.message ||
          "Không thể lưu thông tin lúc này. Vui lòng thử lại sau.",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (passwordStatus.message) {
      setPasswordStatus({ type: "", message: "" });
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (isSavingPassword) return;

    const validationErrors = validatePasswordValues(passwordForm);
    if (Object.keys(validationErrors).length > 0) {
      setPasswordErrors(validationErrors);
      setPasswordStatus({
        type: "error",
        message: "Vui lòng kiểm tra lại thông tin mật khẩu.",
      });
      return;
    }

    setIsSavingPassword(true);
    setPasswordErrors({});
    setPasswordStatus({ type: "", message: "" });

    try {
      const data = await changeAccountPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      setPasswordStatus({
        type: "success",
        message: data.message || "Đổi mật khẩu thành công.",
      });
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setPasswordErrors(responseData.errors);
      }
      setPasswordStatus({
        type: "error",
        message:
          responseData?.message ||
          "Không thể đổi mật khẩu lúc này. Vui lòng thử lại sau.",
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (loadStatus === "loading") {
    return (
      <main className="account-page">
        <div className="account-state" role="status" aria-live="polite">
          Đang tải hồ sơ tài khoản...
        </div>
      </main>
    );
  }

  if (loadStatus === "error") {
    return (
      <main className="account-page">
        <div className="account-state" role="alert">
          <h1>Không thể tải tài khoản</h1>
          <p>{loadError}</p>
          <button
            type="button"
            className="account-btn account-btn--primary"
            onClick={handleRetryLoad}
          >
            Thử tải lại
          </button>
        </div>
      </main>
    );
  }

  const avatarInitial =
    profile?.fullName?.trim()?.charAt(0)?.toUpperCase() || "B";

  return (
    <main className="account-page">
      <header className="account-page-header">
        <p className="account-eyebrow">TÀI KHOẢN CỦA TÔI</p>
        <h1 className="account-page-title">Hồ sơ khách hàng</h1>
      </header>

      <div className="account-layout">
        <aside className="account-sidebar" aria-label="Thông tin tóm tắt">
          <div className="account-identity">
            <div className="account-monogram" aria-hidden="true">
              {avatarInitial}
            </div>
            <div className="account-identity-text">
              <h2 className="account-identity-name">{profile?.fullName}</h2>
              <p className="account-identity-email">{profile?.email}</p>
              {profile?.createdAt ? (
                <p className="account-identity-meta">
                  {formatMemberSince(profile.createdAt)}
                </p>
              ) : null}
            </div>
          </div>

          <nav className="account-nav" aria-label="Danh mục tài khoản">
            <button
              type="button"
              className={`account-nav-item ${
                activeTab === "profile" ? "is-active" : ""
              }`}
              aria-current={activeTab === "profile" ? "page" : undefined}
              onClick={() => setActiveTab("profile")}
            >
              Thông tin cá nhân
            </button>
            <button
              type="button"
              className={`account-nav-item ${
                activeTab === "security" ? "is-active" : ""
              }`}
              aria-current={activeTab === "security" ? "page" : undefined}
              onClick={() => setActiveTab("security")}
            >
              Bảo mật
            </button>
            <Link className="account-nav-item" to="/orders">
              Đơn hàng của tôi
            </Link>
          </nav>

          <button
            type="button"
            className="account-btn account-btn--secondary account-logout-btn"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>
        </aside>

        <section className="account-content" aria-live="polite">
          {activeTab === "profile" ? (
            <form
              className="account-form"
              onSubmit={handleProfileSubmit}
              noValidate
              aria-busy={isSavingProfile}
            >
              <div className="account-section-head">
                <h2>Thông tin cá nhân</h2>
                <p>
                  Lưu thông tin giao hàng mặc định để tự động điền khi đặt hoa.
                </p>
              </div>

              {profileStatus.message ? (
                <div
                  className={`account-notice ${
                    profileStatus.type === "error"
                      ? "account-notice--error"
                      : "account-notice--success"
                  }`}
                  role={profileStatus.type === "error" ? "alert" : "status"}
                >
                  {profileStatus.message}
                </div>
              ) : null}

              <div className="account-field">
                <label htmlFor="account-email" className="account-label">
                  Email
                </label>
                <input
                  id="account-email"
                  type="email"
                  className="account-input account-input--readonly"
                  value={profile?.email || ""}
                  readOnly
                />
                <p className="account-hint">Email tài khoản không thể thay đổi.</p>
              </div>

              <div className="account-field">
                <label htmlFor="account-fullName" className="account-label">
                  Họ và tên
                </label>
                <input
                  id="account-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  className={`account-input ${
                    profileErrors.fullName ? "account-input--error" : ""
                  }`}
                  value={profileForm.fullName}
                  onChange={handleProfileChange}
                  aria-invalid={Boolean(profileErrors.fullName)}
                  aria-describedby={
                    profileErrors.fullName
                      ? "account-fullName-error"
                      : undefined
                  }
                  disabled={isSavingProfile}
                  required
                />
                {profileErrors.fullName ? (
                  <p
                    id="account-fullName-error"
                    className="account-error"
                    role="status"
                  >
                    {profileErrors.fullName}
                  </p>
                ) : null}
              </div>

              <div className="account-field">
                <label htmlFor="account-phone" className="account-label">
                  Số điện thoại
                </label>
                <input
                  id="account-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Ví dụ: 0912345678"
                  className={`account-input ${
                    profileErrors.phone ? "account-input--error" : ""
                  }`}
                  value={profileForm.phone}
                  onChange={handleProfileChange}
                  aria-invalid={Boolean(profileErrors.phone)}
                  aria-describedby={
                    profileErrors.phone ? "account-phone-error" : undefined
                  }
                  disabled={isSavingProfile}
                />
                {profileErrors.phone ? (
                  <p
                    id="account-phone-error"
                    className="account-error"
                    role="status"
                  >
                    {profileErrors.phone}
                  </p>
                ) : null}
              </div>

              <div className="account-field">
                <label htmlFor="account-address" className="account-label">
                  Địa chỉ giao hàng mặc định
                </label>
                <textarea
                  id="account-address"
                  name="address"
                  rows={3}
                  autoComplete="street-address"
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                  className={`account-input account-textarea ${
                    profileErrors.address ? "account-input--error" : ""
                  }`}
                  value={profileForm.address}
                  onChange={handleProfileChange}
                  aria-invalid={Boolean(profileErrors.address)}
                  aria-describedby={
                    profileErrors.address ? "account-address-error" : undefined
                  }
                  disabled={isSavingProfile}
                />
                {profileErrors.address ? (
                  <p
                    id="account-address-error"
                    className="account-error"
                    role="status"
                  >
                    {profileErrors.address}
                  </p>
                ) : null}
              </div>

              <div className="account-meta-row">
                <span className="account-label">Phương thức đăng nhập</span>
                <span className="account-meta-value">
                  {getSignInMethodLabel(profile)}
                </span>
              </div>

              <div className="account-actions">
                <button
                  type="submit"
                  className="account-btn account-btn--primary"
                  disabled={isSavingProfile || !isProfileDirty}
                >
                  {isSavingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          ) : (
            <div className="account-form">
              <div className="account-section-head">
                <h2>Bảo mật</h2>
                <p>Quản lý mật khẩu đăng nhập cho tài khoản Bloomify của bạn.</p>
              </div>

              {profile?.hasPassword ? (
                <form
                  className="account-form"
                  onSubmit={handlePasswordSubmit}
                  noValidate
                  aria-busy={isSavingPassword}
                >
                  {passwordStatus.message ? (
                    <div
                      className={`account-notice ${
                        passwordStatus.type === "error"
                          ? "account-notice--error"
                          : "account-notice--success"
                      }`}
                      role={passwordStatus.type === "error" ? "alert" : "status"}
                    >
                      {passwordStatus.message}
                    </div>
                  ) : null}

                  <div className="account-field">
                    <label
                      htmlFor="account-currentPassword"
                      className="account-label"
                    >
                      Mật khẩu hiện tại
                    </label>
                    <input
                      id="account-currentPassword"
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      className={`account-input ${
                        passwordErrors.currentPassword
                          ? "account-input--error"
                          : ""
                      }`}
                      value={passwordForm.currentPassword}
                      onChange={handlePasswordChange}
                      aria-invalid={Boolean(passwordErrors.currentPassword)}
                      aria-describedby={
                        passwordErrors.currentPassword
                          ? "account-currentPassword-error"
                          : undefined
                      }
                      disabled={isSavingPassword}
                      required
                    />
                    {passwordErrors.currentPassword ? (
                      <p
                        id="account-currentPassword-error"
                        className="account-error"
                        role="status"
                      >
                        {passwordErrors.currentPassword}
                      </p>
                    ) : null}
                  </div>

                  <div className="account-field">
                    <label
                      htmlFor="account-newPassword"
                      className="account-label"
                    >
                      Mật khẩu mới
                    </label>
                    <input
                      id="account-newPassword"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      className={`account-input ${
                        passwordErrors.newPassword ? "account-input--error" : ""
                      }`}
                      value={passwordForm.newPassword}
                      onChange={handlePasswordChange}
                      aria-invalid={Boolean(passwordErrors.newPassword)}
                      aria-describedby={
                        passwordErrors.newPassword
                          ? "account-newPassword-hint account-newPassword-error"
                          : "account-newPassword-hint"
                      }
                      disabled={isSavingPassword}
                      required
                    />
                    <p id="account-newPassword-hint" className="account-hint">
                      Từ 8 đến 64 ký tự (tối đa 72 byte UTF-8).
                    </p>
                    {passwordErrors.newPassword ? (
                      <p
                        id="account-newPassword-error"
                        className="account-error"
                        role="status"
                      >
                        {passwordErrors.newPassword}
                      </p>
                    ) : null}
                  </div>

                  <div className="account-field">
                    <label
                      htmlFor="account-confirmNewPassword"
                      className="account-label"
                    >
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      id="account-confirmNewPassword"
                      name="confirmNewPassword"
                      type="password"
                      autoComplete="new-password"
                      className={`account-input ${
                        passwordErrors.confirmNewPassword
                          ? "account-input--error"
                          : ""
                      }`}
                      value={passwordForm.confirmNewPassword}
                      onChange={handlePasswordChange}
                      aria-invalid={Boolean(passwordErrors.confirmNewPassword)}
                      aria-describedby={
                        passwordErrors.confirmNewPassword
                          ? "account-confirmNewPassword-error"
                          : undefined
                      }
                      disabled={isSavingPassword}
                      required
                    />
                    {passwordErrors.confirmNewPassword ? (
                      <p
                        id="account-confirmNewPassword-error"
                        className="account-error"
                        role="status"
                      >
                        {passwordErrors.confirmNewPassword}
                      </p>
                    ) : null}
                  </div>

                  <div className="account-actions">
                    <button
                      type="submit"
                      className="account-btn account-btn--primary"
                      disabled={isSavingPassword}
                    >
                      {isSavingPassword ? "Đang cập nhật..." : "Đổi mật khẩu"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="account-google-note" role="status">
                  Tài khoản của bạn đang đăng nhập bằng Google nên chưa sử dụng
                  mật khẩu riêng. Hãy tiếp tục đăng nhập với Google cho các lần
                  sau.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
