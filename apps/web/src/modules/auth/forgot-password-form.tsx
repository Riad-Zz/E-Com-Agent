"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";

export function ForgotPasswordForm() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError(t.auth.errors.invalidEmail);
      return;
    }
    toast.success(t.auth.success.otpSent);
    router.push(`/verify-otp?email=${encodeURIComponent(email.trim())}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t.auth.forgotTitle}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t.auth.forgotSubtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <FieldGroup>
          <Field data-invalid={Boolean(error) || undefined}>
            <FieldLabel htmlFor="forgot-email">{t.auth.emailLabel}</FieldLabel>
            <Input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
              placeholder="sara@uneed.sa"
            />
            {error ? (
              <FieldDescription className="text-[#b92b1d]">
                {error}
              </FieldDescription>
            ) : null}
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="w-full">
          {t.auth.sendOtpButton}
        </Button>
      </form>
    </div>
  );
}
