import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ForgotPasswordPage from "./ForgotPasswordPage";
import * as authService from "../services/authService";

vi.mock("../services/authService", () => ({
  sendForgotPasswordOtp: vi.fn(),
  verifyForgotPasswordOtp: vi.fn(),
  resetPasswordWithOtp: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderForgotPasswordPage(initialState) {
  return render(
    <MemoryRouter
      initialEntries={[{ pathname: "/forgot-password", state: initialState }]}
    >
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/login" element={<div>Login Target</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ForgotPasswordPage 3-step OTP flow", () => {
  beforeEach(() => {
    authService.sendForgotPasswordOtp.mockResolvedValue({
      message: "Nếu email đã đăng ký, mã OTP đã được gửi.",
      expiresInSeconds: 300,
      resendCooldownSeconds: 60,
    });
    authService.verifyForgotPasswordOtp.mockResolvedValue({
      message: "Xác minh mã OTP thành công.",
      email: "customer@gmail.com",
      resetToken: "reset-token-abc",
      expiresInSeconds: 600,
    });
    authService.resetPasswordWithOtp.mockResolvedValue({
      message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập.",
    });
  });

  it("completes 3-step forgot password flow and navigates to login", async () => {
    renderForgotPasswordPage({ email: "customer@gmail.com" });

    const emailInput = screen.getByLabelText("Email đã đăng ký");
    expect(emailInput).toHaveValue("customer@gmail.com");

    fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    const otpInput = await screen.findByLabelText("Mã xác minh OTP");
    expect(authService.sendForgotPasswordOtp).toHaveBeenCalledWith(
      "customer@gmail.com"
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Nếu email đã đăng ký, mã OTP đã được gửi."
    );

    fireEvent.change(otpInput, { target: { value: "654321" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác minh mã" }));

    const newPasswordInput = await screen.findByLabelText("Mật khẩu mới");
    expect(authService.verifyForgotPasswordOtp).toHaveBeenCalledWith({
      email: "customer@gmail.com",
      otp: "654321",
    });

    fireEvent.change(newPasswordInput, { target: { value: "NewPass1234" } });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), {
      target: { value: "Mismatch123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng kiểm tra lại mật khẩu mới."
    );
    expect(authService.resetPasswordWithOtp).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), {
      target: { value: "NewPass1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));

    await waitFor(() => {
      expect(authService.resetPasswordWithOtp).toHaveBeenCalledWith({
        email: "customer@gmail.com",
        resetToken: "reset-token-abc",
        newPassword: "NewPass1234",
      });
      expect(screen.getByText("Login Target")).toBeInTheDocument();
    });
  });
});
