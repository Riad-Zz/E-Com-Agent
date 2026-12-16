"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { getDictionary } from "@/dictionaries";

export function SignupForm() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const register = useAuthStore((s) => s.register);

  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string | undefined>>({});
  const [pending, setPending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const nextErrors: Record<string, string> = {};

    if (!firstName.trim()) nextErrors.firstName = t.auth.errors.requiredField;
    if (!lastName.trim()) nextErrors.lastName = t.auth.errors.requiredField;
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = t.auth.errors.invalidEmail;
    }
    if (password.length < 6) nextErrors.password = t.auth.errors.passwordMin;
    if (!agreed) nextErrors.agreed = t.auth.errors.acceptTerms;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setPending(true);
    try {
      await register({ firstName, lastName, email, password });
      toast.success(t.auth.success.registered);
      router.push("/");
    } catch (err) {
      if (err instanceof Error && err.message === "EMAIL_EXISTS") {
        setFormError(t.auth.errors.emailAlreadyUsed);
      } else {
        setFormError(t.auth.errors.invalidCredentials);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t.auth.signupTitle}
        </h1>
        <p className="text-sm text-muted-foreground">{t.auth.signupSubtitle}</p>
      </div>

      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <FieldGroup>
          <Field data-invalid={Boolean(errors.firstName) || undefined}>
            <FieldLabel htmlFor="signup-first">
              {t.auth.firstNameLabel}
            </FieldLabel>
            <Input
              id="signup-first"
              name="firstName"
              autoComplete="given-name"
              value={firstName}
              aria-invalid={Boolean(errors.firstName)}
              onChange={(e) => {
                setFirstName(e.target.value);
                if (errors.firstName) setErrors((p) => ({ ...p, firstName: undefined }));
              }}
            />
            {errors.firstName ? (
              <FieldDescription className="text-[#b92b1d]">
                {errors.firstName}
              </FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={Boolean(errors.lastName) || undefined}>
            <FieldLabel htmlFor="signup-last">
              {t.auth.lastNameLabel}
            </FieldLabel>
            <Input
              id="signup-last"
              name="lastName"
              autoComplete="family-name"
              value={lastName}
              aria-invalid={Boolean(errors.lastName)}
              onChange={(e) => {
                setLastName(e.target.value);
                if (errors.lastName) setErrors((p) => ({ ...p, lastName: undefined }));
              }}
            />
            {errors.lastName ? (
              <FieldDescription className="text-[#b92b1d]">
                {errors.lastName}
              </FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={Boolean(errors.email) || undefined}>
            <FieldLabel htmlFor="signup-email">{t.auth.emailLabel}</FieldLabel>
            <Input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              aria-invalid={Boolean(errors.email)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
            />
            {errors.email ? (
              <FieldDescription className="text-[#b92b1d]">
                {errors.email}
              </FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={Boolean(errors.password) || undefined}>
            <FieldLabel htmlFor="signup-password">
              {t.auth.passwordLabel}
            </FieldLabel>
            <Input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              aria-invalid={Boolean(errors.password)}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
            />
            {errors.password ? (
              <FieldDescription className="text-[#b92b1d]">
                {errors.password}
              </FieldDescription>
            ) : null}
          </Field>
        </FieldGroup>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="signup-terms"
            className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
          >
            <Checkbox
              id="signup-terms"
              checked={agreed}
              onCheckedChange={(checked) => {
                setAgreed(Boolean(checked));
                if (errors.agreed) setErrors((p) => ({ ...p, agreed: undefined }));
              }}
            />
            <span>{t.auth.agreeTerms}</span>
          </label>
          {errors.agreed ? (
            <p className="text-xs text-[#b92b1d]">{errors.agreed}</p>
          ) : null}
        </div>

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {t.auth.signupButton}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t.auth.haveAccountPrompt}{" "}
        <Link
          href="/login"
          className="font-semibold text-foreground hover:underline"
        >
          {t.auth.loginLink}
        </Link>
      </p>
    </div>
  );
}
