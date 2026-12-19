import { Redirect } from "expo-router";

/** Phone OTP is retired. Email/password lives on /(auth)/phone. */
export default function AuthVerifyRedirect() {
  return <Redirect href="/(auth)/phone" />;
}
