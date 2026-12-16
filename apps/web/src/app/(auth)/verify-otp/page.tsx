import * as React from "react";
import { AuthSplitShell } from "@/modules/auth/auth-split-shell";
import { VerifyOtpForm } from "@/modules/auth/verify-otp-form";

export default function VerifyOtpPage() {
  return (
    <AuthSplitShell
      imagePath="models/Enter OTP Model - Woman in Grid Outfit.jpg"
      imageAlt="UNeed editorial fashion portrait"
      backHref="/forgot-password"
    >
      <React.Suspense fallback={null}>
        <VerifyOtpForm />
      </React.Suspense>
    </AuthSplitShell>
  );
}
