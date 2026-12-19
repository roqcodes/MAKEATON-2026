import { useState } from "react";
import { Redirect, useRouter } from "expo-router";
import { Screen, ScreenHeader, Input, Button, Banner } from "@/components/ui";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCopy } from "@/hooks/useCopy";

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function AuthEmailScreen() {
  const router = useRouter();
  const copy = useCopy();
  const languageChosen = useAppStore((s) => s.languageChosen);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);

  if (!languageChosen) {
    return <Redirect href="/(onboarding)" />;
  }
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);
  const authError = useAuthStore((s) => s.authError);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmNote, setConfirmNote] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const goAfterAuth = () => {
    if (!onboardingCompleted) {
      router.replace("/(onboarding)/profile");
      return;
    }
    router.replace("/(tabs)");
  };

  const submit = async () => {
    const nextEmail = email.trim();
    if (!looksLikeEmail(nextEmail)) {
      setFieldError(copy("authEmailError"));
      return;
    }
    if (password.length < 6) {
      setFieldError(copy("authPasswordError"));
      return;
    }
    setFieldError(null);
    setConfirmNote(null);
    setLoading(true);
    const result =
      mode === "signin"
        ? await signInWithEmail(nextEmail, password)
        : await signUpWithEmail(nextEmail, password);
    setLoading(false);
    if (!result.ok) return;
    if (result.needsEmailConfirm) {
      setConfirmNote(copy("authConfirmEmail"));
      setMode("signin");
      return;
    }
    goAfterAuth();
  };

  return (
    <Screen scroll>
      <ScreenHeader
        title={mode === "signin" ? copy("authTitle") : copy("authCreateAccount")}
        subtitle={copy("authSubtitle")}
      />
      <Input
        label={copy("authEmailLabel")}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        error={fieldError && !looksLikeEmail(email) ? fieldError : undefined}
      />
      <Input
        className="mt-4"
        label={copy("authPasswordLabel")}
        autoCapitalize="none"
        autoComplete={mode === "signin" ? "password" : "new-password"}
        secureTextEntry
        placeholder="••••••••"
        value={password}
        onChangeText={setPassword}
        error={fieldError && password.length < 6 ? fieldError : undefined}
      />
      {confirmNote ? <Banner title={copy("authTitle")} message={confirmNote} className="mt-4" /> : null}
      {authError ? <Banner title={copy("authFailed")} message={authError} className="mt-4" /> : null}
      <Button
        title={mode === "signin" ? copy("authSignIn") : copy("authCreateAccount")}
        className="mt-6"
        loading={loading}
        onPress={submit}
      />
      <Button
        title={mode === "signin" ? copy("authNeedAccount") : copy("authHaveAccount")}
        variant="ghost"
        className="mt-3"
        onPress={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setConfirmNote(null);
        }}
      />
    </Screen>
  );
}
