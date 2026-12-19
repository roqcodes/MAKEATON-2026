import { Suspense } from "react";

import { AuthScreen } from "@/app/(auth)/auth-screen";

export default function LoginPage() {
  return (
    <Suspense>
      <AuthScreen initialMode="sign-in" />
    </Suspense>
  );
}
