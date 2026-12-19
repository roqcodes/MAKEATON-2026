import { Suspense } from "react";

import { AuthScreen } from "@/app/(auth)/auth-screen";

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthScreen initialMode="register" />
    </Suspense>
  );
}
