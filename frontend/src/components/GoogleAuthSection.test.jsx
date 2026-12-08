import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GoogleAuthSection from "./GoogleAuthSection";
import { AuthContext } from "../context/AuthContext";

afterEach(cleanup);

function renderWithAuth(loginWithGoogleMock, onAuthenticated = vi.fn()) {
  return {
    onAuthenticated,
    ...render(
      <AuthContext.Provider
        value={{
          user: null,
          isLoadingSession: false,
          login: vi.fn(),
          loginWithGoogle: loginWithGoogleMock,
          logout: vi.fn(),
          refreshSession: vi.fn(),
        }}
      >
        <GoogleAuthSection
          googleClientId="test-client-id"
          onAuthenticated={onAuthenticated}
          renderGoogleButton={({ onSuccess, isSubmitting }) => (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onSuccess({ credential: "google-id-token-123" })}
            >
              Tiếp tục với Google
            </button>
          )}
        />
      </AuthContext.Provider>
    ),
  };
}

describe("GoogleAuthSection", () => {
  it("hides Google section when googleClientId is missing", () => {
    const { container } = render(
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
        <GoogleAuthSection googleClientId="" />
      </AuthContext.Provider>
    );

    expect(container.firstChild).toBeNull();
  });

  it("authenticates Customer with Google credential and invokes onAuthenticated", async () => {
    const loginWithGoogle = vi.fn().mockResolvedValue({
      message: "Đăng nhập thành công",
      user: { id: "u1", fullName: "Hoa", email: "hoa@example.com", role: "CUSTOMER" },
    });
    const { onAuthenticated } = renderWithAuth(loginWithGoogle);

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));

    await waitFor(() => {
      expect(loginWithGoogle).toHaveBeenCalledWith({
        credential: "google-id-token-123",
      });
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
    });
  });

  it("handles 409 ACCOUNT_LINK_REQUIRED by asking for password, linking, and clearing credential", async () => {
    const linkRequiredError = {
      response: {
        status: 409,
        data: {
          message: "Email này đã có tài khoản.",
          error: { code: "ACCOUNT_LINK_REQUIRED" },
        },
      },
    };
    const loginWithGoogle = vi
      .fn()
      .mockRejectedValueOnce(linkRequiredError)
      .mockResolvedValueOnce({
        message: "Đăng nhập thành công",
        user: { id: "u1", fullName: "Hoa", email: "hoa@example.com", role: "CUSTOMER" },
      });

    const { onAuthenticated } = renderWithAuth(loginWithGoogle);

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));

    const passwordInput = await screen.findByLabelText("Mật khẩu hiện tại");
    fireEvent.change(passwordInput, { target: { value: "oldpassword123" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận liên kết" }));

    await waitFor(() => {
      expect(loginWithGoogle).toHaveBeenNthCalledWith(2, {
        credential: "google-id-token-123",
        password: "oldpassword123",
      });
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
      expect(screen.queryByLabelText("Mật khẩu hiện tại")).toBeNull();
    });
  });

  it("cancels linking flow and clears temporary credential", async () => {
    const loginWithGoogle = vi.fn().mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          message: "Email này đã có tài khoản.",
          error: { code: "ACCOUNT_LINK_REQUIRED" },
        },
      },
    });

    renderWithAuth(loginWithGoogle);

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));
    await screen.findByLabelText("Mật khẩu hiện tại");

    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(screen.queryByLabelText("Mật khẩu hiện tại")).toBeNull();
    expect(screen.getByRole("button", { name: "Tiếp tục với Google" })).toBeInTheDocument();
  });

  it("shows 403 FORBIDDEN message when Admin attempts Google login", async () => {
    const loginWithGoogle = vi.fn().mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          message:
            "Tài khoản này không đăng nhập bằng Google được. Vui lòng dùng email và mật khẩu.",
          error: { code: "FORBIDDEN" },
        },
      },
    });

    renderWithAuth(loginWithGoogle);
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Tài khoản này không đăng nhập bằng Google được. Vui lòng dùng email và mật khẩu."
    );
  });
});
