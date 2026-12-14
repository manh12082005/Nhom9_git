import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GoogleAuthSection from "./GoogleAuthSection";
import { AuthContext } from "../context/AuthContext";

afterEach(cleanup);

function renderWithAuth(
  loginWithGoogleMock,
  {
    onAuthenticated = vi.fn(),
    onAccountNotFound = vi.fn(),
    mode = "login",
  } = {}
) {
  return {
    onAuthenticated,
    onAccountNotFound,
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
          mode={mode}
          onAuthenticated={onAuthenticated}
          onAccountNotFound={onAccountNotFound}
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
        mode: "login",
      });
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
    });
  });

  it("invokes onAccountNotFound with email and fullName when 404 ACCOUNT_NOT_FOUND is returned", async () => {
    const loginWithGoogle = vi.fn().mockRejectedValueOnce({
      response: {
        status: 404,
        data: {
          message: "Email này chưa có tài khoản. Vui lòng đăng ký.",
          error: { code: "ACCOUNT_NOT_FOUND" },
          email: "newuser@gmail.com",
          fullName: "New User",
        },
      },
    });

    const { onAccountNotFound } = renderWithAuth(loginWithGoogle, {
      mode: "login",
    });

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục với Google" }));

    await waitFor(() => {
      expect(onAccountNotFound).toHaveBeenCalledWith({
        email: "newuser@gmail.com",
        fullName: "New User",
        message: "Email này chưa có tài khoản. Vui lòng đăng ký.",
      });
    });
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
