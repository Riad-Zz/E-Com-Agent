import * as React from "react";
import { AuthSplitShell } from "@/modules/auth/auth-split-shell";
import { LoginForm } from "@/modules/auth/login-form";

export default function LoginPage() {
  return (
    <AuthSplitShell
      imagePath="models/Login Model - Woman in Blue Beanie.jpg"
      imageAlt="UNeed editorial fashion portrait"
    >
      <React.Suspense fallback={null}>
        <LoginForm />
      </React.Suspense>
    </AuthSplitShell>
  );
}
