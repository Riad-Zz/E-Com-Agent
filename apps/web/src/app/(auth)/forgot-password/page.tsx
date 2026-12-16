import * as React from "react";
import { AuthSplitShell } from "@/modules/auth/auth-split-shell";
import { ForgotPasswordForm } from "@/modules/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthSplitShell
      imagePath="models/Forgot Password Model - Woman in Yellow Dress.jpg"
      imageAlt="UNeed editorial fashion portrait"
      backHref="/login"
    >
      <ForgotPasswordForm />
    </AuthSplitShell>
  );
}
