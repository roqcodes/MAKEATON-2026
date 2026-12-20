import { useState } from "react";
import { Pressable, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Languages, Mail } from "lucide-react-native";
import { Input, Button, Banner, AppText } from "@/components/ui";
import { KeyboardFormLayout } from "@/components/layout/KeyboardFormLayout";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";
import { languageNativeName } from "@/constants/languages";

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function AuthEmailScreen() {
  const router = useRouter();
  const copy = useCopy();
  const languageChosen = useAppStore((s) => s.languageChosen);
  const language = useAppStore((s) => s.language);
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

  const goAfterAuth = (signedInRole?: "farmer" | "operator") => {
    if (signedInRole === "operator") {
      router.replace("/(operator)/index");
      return;
    }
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
    goAfterAuth(result.role);
  };

  return (
    <KeyboardFormLayout
      footer={
        <>
          <Button
            title={mode === "signin" ? copy("authSignIn") : copy("authCreateAccount")}
            size="lg"
            loading={loading}
            onPress={submit}
          />
          <Button
            title={mode === "signin" ? copy("authNeedAccount") : copy("authHaveAccount")}
            variant="ghost"
            size="md"
            className="mt-2 w-full"
            onPress={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setConfirmNote(null);
              setFieldError(null);
            }}
          />
        </>
      }
    >
      <View className="mb-4 flex-row items-start justify-between gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
          <Mail size={26} color={colors.primary} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy("accountLanguage")}
          onPress={() => router.push({ pathname: "/(onboarding)", params: { from: "auth" } })}
          className="flex-row items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 active:opacity-90"
        >
          <Languages size={18} color={colors.primary} />
          <AppText variant="label">{languageNativeName(language)}</AppText>
        </Pressable>
      </View>
      <AppText variant="title">
        {mode === "signin" ? copy("authTitle") : copy("authCreateAccount")}
      </AppText>
      <AppText variant="body" muted className="mt-2">
        {copy("authSubtitle")}
      </AppText>

      <View className="mt-8 gap-4">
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
          label={copy("authPasswordLabel")}
          autoCapitalize="none"
          autoComplete={mode === "signin" ? "password" : "new-password"}
          secureTextEntry
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          error={fieldError && password.length < 6 ? fieldError : undefined}
        />
      </View>

      {confirmNote ? <Banner title={copy("authTitle")} message={confirmNote} className="mt-4" /> : null}
      {authError ? <Banner title={copy("authFailed")} message={authError} className="mt-4" /> : null}
    </KeyboardFormLayout>
  );
}
