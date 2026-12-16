"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FiEye, FiEyeOff, FiShield, FiUser } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { getDictionary } from "@/dictionaries";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const deniedReason = searchParams.get("denied");

  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const login = useAuthStore((s) => s.login);
  const completeTwoFactor = useAuthStore((s) => s.completeTwoFactor);
  const quickSwitchRole = useAuthStore((s) => s.quickSwitchRole);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
  }>({});
  const [pending, setPending] = React.useState(false);
  const [twoFactorUserId, setTwoFactorUserId] = React.useState<string | null>(
    null
  );
  const [otpCode, setOtpCode] = React.useState("");

  const resolveDestination = (role: "User" | "Admin") => {
    if (
      redirectTarget &&
      redirectTarget.startsWith("/") &&
      !redirectTarget.startsWith("//") &&
      !redirectTarget.startsWith("/\\")
    ) {
      if (redirectTarget.startsWith("/admin") && role !== "Admin") {
        return "/";
      }
      return redirectTarget;
    }
    return role === "Admin" ? "/admin" : "/";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = t.auth.errors.invalidEmail;
    }
    if (password.length < 6) {
      nextErrors.password = t.auth.errors.passwordMin;
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setPending(true);
    try {
      const result = await login(email, password);
      if (result.status === "error") {
        setFormError(
          result.code === "restricted"
            ? t.auth.errors.restrictedAccount
            : t.auth.errors.invalidCredentials
        );
        return;
      }
      if (result.status === "otp_required") {
        setTwoFactorUserId(result.userId);
        toast.info(t.auth.success.otpSent);
        return;
      }
      toast.success(t.auth.success.loggedIn);
      if (useAuthStore.getState().lastMergeAdjustedItems.length > 0) {
        toast.info(t.cart.mergeCappedNotice);
        useAuthStore.getState().clearMergeNotice();
      }
      router.push(resolveDestination(result.user.role));
    } finally {
      setPending(false);
    }
  };

  const handleTwoFactorVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorUserId) return;
    const user = await completeTwoFactor(twoFactorUserId, otpCode);
    if (!user) {
      setFormError(t.auth.errors.invalidOtp);
      return;
    }
    toast.success(t.auth.success.loggedIn);
    if (useAuthStore.getState().lastMergeAdjustedItems.length > 0) {
      toast.info(t.cart.mergeCappedNotice);
      useAuthStore.getState().clearMergeNotice();
    }
    router.push(resolveDestination(user.role));
  };

  const handleQuickRole = async (role: "User" | "Admin") => {
    setFormError(null);
    const user = await quickSwitchRole(role);
    toast.success(t.auth.success.loggedIn);
    if (useAuthStore.getState().lastMergeAdjustedItems.length > 0) {
      toast.info(t.cart.mergeCappedNotice);
      useAuthStore.getState().clearMergeNotice();
    }
    router.push(resolveDestination(user.role));
  };

  if (twoFactorUserId) {
    return (
      <form onSubmit={handleTwoFactorVerify} className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t.auth.otpTitle}
          </h1>
          <p className="text-sm text-muted-foreground">{t.auth.otpSubtitle}</p>
        </div>

        {formError ? (
          <Alert variant="destructive">
            <AlertTitle>{t.common.noticeLabel}</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div dir="ltr" className="flex justify-center">
          <InputOTP
            maxLength={5}
            value={otpCode}
            onChange={(val) => setOtpCode(val)}
          >
            <InputOTPGroup className="gap-2 sm:gap-3">
              {[0, 1, 2, 3, 4].map((slot) => (
                <InputOTPSlot
                  key={slot}
                  index={slot}
                  className="size-11 rounded-lg border border-input text-base font-bold sm:size-12 sm:text-lg"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Button type="submit" size="lg" className="w-full">
          {t.auth.verifyButton}
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t.auth.welcomeTitle}
        </h1>
        <p className="text-sm text-muted-foreground">{t.auth.loginSubtitle}</p>
      </div>

      {/* 2 pre-seeded mock accounts before/on auth screen */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-tile p-3.5">
        <p className="text-xs font-semibold text-foreground">
          {t.auth.demoQuickTitle}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleQuickRole("User")}
          >
            <FiUser data-icon="inline-start" aria-hidden="true" />
            {t.auth.demoUserCta}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleQuickRole("Admin")}
          >
            <FiShield data-icon="inline-start" aria-hidden="true" />
            {t.auth.demoAdminCta}
          </Button>
        </div>
      </div>

      {deniedReason === "admin" && !formError ? (
        <Alert variant="destructive" role="status">
          <AlertTitle>{t.admin.guard.accessDeniedTitle}</AlertTitle>
          <AlertDescription>{t.admin.guard.accessDeniedDesc}</AlertDescription>
        </Alert>
      ) : null}

      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <FieldGroup>
          <Field data-invalid={Boolean(fieldErrors.email) || undefined}>
            <FieldLabel htmlFor="login-email">{t.auth.emailLabel}</FieldLabel>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              aria-invalid={Boolean(fieldErrors.email)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="sara@uneed.sa"
            />
            {fieldErrors.email ? (
              <FieldDescription className="text-[#b92b1d]">
                {fieldErrors.email}
              </FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={Boolean(fieldErrors.password) || undefined}>
            <FieldLabel htmlFor="login-password">
              {t.auth.passwordLabel}
            </FieldLabel>
            <div className="relative">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="••••••••"
                className="pe-12"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 end-0 flex cursor-pointer items-center px-3.5 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <FiEyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <FiEye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <FieldDescription className="text-[#b92b1d]">
                {fieldErrors.password}
              </FieldDescription>
            ) : null}
          </Field>
        </FieldGroup>

        <div className="flex items-center justify-between gap-4">
          <label
            htmlFor="remember-me"
            className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
          >
            <Checkbox
              id="remember-me"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
            />
            <span>{t.auth.rememberMe}</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-foreground hover:underline"
          >
            {t.auth.forgotPassword}
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {t.auth.loginButton}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t.auth.noAccountPrompt}{" "}
        <Link
          href="/signup"
          className="font-semibold text-foreground hover:underline"
        >
          {t.auth.createAccountLink}
        </Link>
      </p>
    </div>
  );
}
