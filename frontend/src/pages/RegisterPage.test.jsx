import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RegisterPage from "./RegisterPage";
import { AuthContext } from "../context/AuthContext";
import * as authService from "../services/authService";

vi.mock("../services/authService", () => ({
  registerCustomer: vi.fn(),
  sendRegisterOtp: vi.fn(),
  verifyRegisterOtp: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderRegisterPage(initialState) {
  return render(
    <GoogleOAuthProvider clientId="test-client-id">
      <AuthContext.Provider
        value={{
          user: null,
          isLoadingSession: false,
          login: vi.fn(),
          loginWithGoogle: vi.fn(),
          logout: vi.fn(),
          refreshSession: vi.fn(),
        }}
      >
        <MemoryRouter
          initialEntries={[{ pathname: "/register", state: initialState }]}
        >
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<div>Login Target</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </GoogleOAuthProvider>
  );
}

describe("RegisterPage 3-step OTP flow", () => {
  beforeEach(() => {
    authService.sendRegisterOtp.mockResolvedValue({
      message: "Mã OTP đã được gửi đến email của bạn.",
      email: "hoa@gmail.com",
      expiresInSeconds: 300,
      resendCooldownSeconds: 60,
    });
    authService.verifyRegisterOtp.mockResolvedValue({
      message: "Xác minh email thành công.",
      email: "hoa@gmail.com",
      verificationToken: "verify-token-xyz",
      expiresInSeconds: 600,
    });
    authService.registerCustomer.mockResolvedValue({
      message: "Đăng ký thành công, vui lòng đăng nhập",
      user: { id: "u1", fullName: "Nguyễn Hoa", email: "hoa@gmail.com", role: "CUSTOMER" },
    });
  });

  it("prefills email from navigation state and completes 3-step OTP registration", async () => {
    renderRegisterPage({
      email: "hoa@gmail.com",
      fullName: "Nguyễn Hoa",
      message: "Email này chưa có tài khoản. Vui lòng hoàn tất đăng ký.",
    });

    const emailInput = screen.getByLabelText("Email (khuyến khích dùng Gmail)");
    expect(emailInput).toHaveValue("hoa@gmail.com");

    fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    const otpInput = await screen.findByLabelText("Mã xác minh OTP");
    expect(authService.sendRegisterOtp).toHaveBeenCalledWith("hoa@gmail.com");

    fireEvent.change(otpInput, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác minh mã" }));

    const fullNameInput = await screen.findByLabelText("Họ và tên");
    expect(authService.verifyRegisterOtp).toHaveBeenCalledWith({
      email: "hoa@gmail.com",
      otp: "123456",
    });
    expect(fullNameInput).toHaveValue("Nguyễn Hoa");

    fireEvent.change(screen.getByLabelText("Số điện thoại (tùy chọn)"), {
      target: { value: "0912345678" },
    });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), {
      target: { value: "Password123" },
    });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu"), {
      target: { value: "Password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    await waitFor(() => {
      expect(authService.registerCustomer).toHaveBeenCalledWith({
        fullName: "Nguyễn Hoa",
        email: "hoa@gmail.com",
        phone: "0912345678",
        password: "Password123",
        verificationToken: "verify-token-xyz",
      });
      expect(screen.getByText("Login Target")).toBeInTheDocument();
    });
  });

  it("validates 6-digit OTP and lets user return to step 1 via Đổi email", async () => {
    renderRegisterPage();

    fireEvent.change(screen.getByLabelText("Email (khuyến khích dùng Gmail)"), {
      target: { value: "hoa@gmail.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    const otpInput = await screen.findByLabelText("Mã xác minh OTP");
    fireEvent.change(otpInput, { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác minh mã" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã OTP phải gồm đúng 6 chữ số"
    );
    expect(authService.verifyRegisterOtp).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Đổi email" }));
    expect(
      screen.getByLabelText("Email (khuyến khích dùng Gmail)")
    ).toBeInTheDocument();
  });
});
