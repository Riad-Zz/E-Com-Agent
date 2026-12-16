import * as React from "react";
import { AuthSplitShell } from "@/modules/auth/auth-split-shell";
import { SignupForm } from "@/modules/auth/signup-form";

export default function SignupPage() {
  return (
    <AuthSplitShell
      imagePath="models/Signup Model - Man in Camel Coat.jpg"
      imageAlt="UNeed menswear editorial portrait"
    >
      <SignupForm />
    </AuthSplitShell>
  );
}
