import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginForm } from "@/modules/auth/login-form";
import { SignupForm } from "@/modules/auth/signup-form";
import { VerifyOtpForm } from "@/modules/auth/verify-otp-form";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { authRepository } from "@/repositories/auth-repository";

const pushMock = vi.fn();
let mockRedirect = "/checkout";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockRedirect ? `redirect=${mockRedirect}` : ""),
}));

describe("UNeed Task 7: Auth Split Pages (01-04), Quick Switcher & Restricted Guard", () => {
  beforeEach(() => {
    window.localStorage.clear();
    pushMock.mockReset();
    mockRedirect = "/checkout";
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useAuthStore.setState({ user: null, hydrated: true });
  });

  it("authenticates User/Admin demo buttons and respects ?redirect=/checkout and /admin", async () => {
    const { unmount } = render(<LoginForm />);

    fireEvent.click(screen.getByRole("button", { name: /Sign in as User/i }));
    await waitFor(() => {
      expect(useAuthStore.getState().user?.role).toBe("User");
      expect(pushMock).toHaveBeenCalledWith("/checkout");
    });

    unmount();
    pushMock.mockReset();
    mockRedirect = "";
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /Sign in as Admin/i }));
    await waitFor(() => {
      expect(useAuthStore.getState().user?.role).toBe("Admin");
      expect(pushMock).toHaveBeenCalledWith("/admin");
    });
  });

  it("displays restricted error when a restricted user tries to sign in", async () => {
    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "noura@uneed.sa" },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/restricted/i);
    });
  });

  it("registers a new User account via SignupForm (FR02)", async () => {
    render(<SignupForm />);

    fireEvent.change(screen.getByLabelText(/First Name/i), {
      target: { value: "Lama" },
    });
    fireEvent.change(screen.getByLabelText(/Last Name/i), {
      target: { value: "Alharbi" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "lama@uneed.sa" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "Secret123!" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /^Signup$/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().user?.email).toBe("lama@uneed.sa");
      expect(useAuthStore.getState().user?.role).toBe("User");
    });
  });

  it("verifies OTP and updates password inline before redirecting to login", async () => {
    render(<VerifyOtpForm initialEmail="sara@uneed.sa" />);

    const otpInput = screen.getByRole("textbox");
    fireEvent.change(otpInput, { target: { value: "31245" } });
    fireEvent.click(screen.getByRole("button", { name: /Verify/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/New Password/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/New Password/i), {
      target: { value: "NewPass99!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Update Password/i }));

    await waitFor(async () => {
      expect(pushMock).toHaveBeenCalledWith("/login");
      const loginCheck = await authRepository.login("sara@uneed.sa", "NewPass99!");
      expect(loginCheck.status).toBe("ok");
    });
  });

  it("blocks protocol-relative ?redirect=//evil.com bypass and prompts 2FA OTP for omar@uneed.sa", async () => {
    mockRedirect = "//evil.com";
    const { unmount } = render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /Sign in as User/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/");
    });

    unmount();
    pushMock.mockReset();
    mockRedirect = "";
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "omar@uneed.sa" },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter OTP/i)).toBeInTheDocument();
    });
  });
});
