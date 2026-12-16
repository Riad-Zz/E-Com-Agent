"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authRepository } from "@/repositories/auth-repository";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";

interface VerifyOtpFormProps {
  initialEmail?: string;
}

export function VerifyOtpForm({ initialEmail }: VerifyOtpFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetEmail =
    initialEmail || searchParams.get("email") || "sara@uneed.sa";

  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [otp, setOtp] = React.useState("");
  const [verified, setVerified] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const ok = await authRepository.verifyOtp(targetEmail, otp);
    if (!ok) {
      setError(t.auth.errors.invalidOtp);
      return;
    }
    setVerified(true);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError(t.auth.errors.passwordMin);
      return;
    }
    await authRepository.resetPassword(targetEmail, newPassword);
    toast.success(t.auth.success.passwordReset);
    router.push("/login");
  };

  if (verified) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t.auth.newPasswordTitle}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t.auth.newPasswordSubtitle}
          </p>
        </div>

        <form onSubmit={handleReset} noValidate className="flex flex-col gap-5">
          <FieldGroup>
            <Field data-invalid={Boolean(error) || undefined}>
              <FieldLabel htmlFor="reset-password">
                {t.auth.newPasswordLabel}
              </FieldLabel>
              <Input
                id="reset-password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                aria-invalid={Boolean(error)}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
              {error ? (
                <FieldDescription className="text-[#b92b1d]">
                  {error}
                </FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>

          <Button type="submit" size="lg" className="w-full">
            {t.auth.resetPasswordButton}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t.auth.otpTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t.auth.otpSubtitle} ({targetEmail})
        </p>
      </div>

      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleVerify} className="flex flex-col gap-6">
        <div dir="ltr" className="flex justify-start">
          <InputOTP maxLength={5} value={otp} onChange={setOtp}>
            <InputOTPGroup className="gap-2 sm:gap-3">
              {[0, 1, 2, 3, 4].map((slot) => (
                <InputOTPSlot
                  key={slot}
                  index={slot}
                  className="size-11 rounded-lg border border-input text-base font-bold sm:size-13 sm:text-lg"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Button type="submit" size="lg" className="w-full">
          {t.auth.verifyButton}
        </Button>
      </form>
    </div>
  );
}
