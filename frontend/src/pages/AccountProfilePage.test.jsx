import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AccountProfilePage from "./AccountProfilePage";
import { AuthContext } from "../context/AuthContext";
import * as accountService from "../services/accountService";

vi.mock("../services/accountService", () => ({
  fetchAccountProfile: vi.fn(),
  updateAccountProfile: vi.fn(),
  changeAccountPassword: vi.fn(),
}));

afterEach(cleanup);

function renderAccountPage({
  logout = vi.fn().mockResolvedValue(undefined),
  updateUser = vi.fn(),
} = {}) {
  return {
    logout,
    updateUser,
    ...render(
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user: { id: "u1", fullName: "Nguyen Van A", email: "a@example.com", role: "CUSTOMER" },
            isLoadingSession: false,
            login: vi.fn(),
            loginWithGoogle: vi.fn(),
            updateUser,
            logout,
            refreshSession: vi.fn(),
          }}
        >
          <AccountProfilePage />
        </AuthContext.Provider>
      </MemoryRouter>
    ),
  };
}

describe("AccountProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and displays customer profile details and updates profile successfully", async () => {
    accountService.fetchAccountProfile.mockResolvedValue({
      user: {
        id: "u1",
        fullName: "Nguyen Van A",
        email: "a@example.com",
        phone: "0912345678",
        address: "123 Pho Hue, Ha Noi",
        role: "CUSTOMER",
        createdAt: "2026-12-01T00:00:00.000Z",
        hasPassword: true,
        hasGoogleLinked: false,
      },
    });
    accountService.updateAccountProfile.mockResolvedValue({
      message: "Đã cập nhật thông tin tài khoản.",
      user: {
        id: "u1",
        fullName: "Tran Thi B",
        email: "a@example.com",
        phone: "0987654321",
        address: "456 Le Loi, TP HCM",
        role: "CUSTOMER",
        createdAt: "2026-12-01T00:00:00.000Z",
        hasPassword: true,
        hasGoogleLinked: false,
      },
    });

    const { updateUser } = renderAccountPage();

    const nameInput = await screen.findByLabelText("Họ và tên");
    expect(nameInput).toHaveValue("Nguyen Van A");
    expect(screen.getByLabelText("Email")).toHaveAttribute("readonly");

    fireEvent.change(nameInput, { target: { value: "Tran Thi B" } });
    fireEvent.change(screen.getByLabelText("Số điện thoại"), {
      target: { value: "0987654321" },
    });
    fireEvent.change(screen.getByLabelText("Địa chỉ giao hàng mặc định"), {
      target: { value: "456 Le Loi, TP HCM" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(accountService.updateAccountProfile).toHaveBeenCalledWith({
        fullName: "Tran Thi B",
        phone: "0987654321",
        address: "456 Le Loi, TP HCM",
      });
      expect(updateUser).toHaveBeenCalledWith({
        fullName: "Tran Thi B",
        email: "a@example.com",
        role: "CUSTOMER",
      });
      expect(
        screen.getByText("Đã cập nhật thông tin tài khoản.")
      ).toBeInTheDocument();
    });
  });

  it("changes password in Security tab for password-enabled customer", async () => {
    accountService.fetchAccountProfile.mockResolvedValue({
      user: {
        id: "u1",
        fullName: "Nguyen Van A",
        email: "a@example.com",
        phone: "",
        address: "",
        role: "CUSTOMER",
        createdAt: "2026-12-01T00:00:00.000Z",
        hasPassword: true,
        hasGoogleLinked: true,
      },
    });
    accountService.changeAccountPassword.mockResolvedValue({
      message: "Đổi mật khẩu thành công.",
    });

    renderAccountPage();
    await screen.findByLabelText("Họ và tên");

    fireEvent.click(screen.getByRole("button", { name: "Bảo mật" }));

    fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), {
      target: { value: "OldPassword123" },
    });
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), {
      target: { value: "NewPassword123" },
    });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), {
      target: { value: "NewPassword123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));

    await waitFor(() => {
      expect(accountService.changeAccountPassword).toHaveBeenCalledWith({
        currentPassword: "OldPassword123",
        newPassword: "NewPassword123",
      });
      expect(screen.getByText("Đổi mật khẩu thành công.")).toBeInTheDocument();
      expect(screen.getByLabelText("Mật khẩu hiện tại")).toHaveValue("");
    });
  });

  it("shows Google-only security notice and supports logout", async () => {
    accountService.fetchAccountProfile.mockResolvedValue({
      user: {
        id: "u2",
        fullName: "Google User",
        email: "g@example.com",
        phone: "",
        address: "",
        role: "CUSTOMER",
        createdAt: "2026-12-01T00:00:00.000Z",
        hasPassword: false,
        hasGoogleLinked: true,
      },
    });

    const { logout } = renderAccountPage();
    await screen.findByLabelText("Họ và tên");

    fireEvent.click(screen.getByRole("button", { name: "Bảo mật" }));
    expect(
      screen.getByText(/đang đăng nhập bằng Google nên chưa sử dụng mật khẩu riêng/i)
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Mật khẩu hiện tại")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
    });
  });
});
