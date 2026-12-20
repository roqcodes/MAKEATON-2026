import { View } from "react-native";
import { LogOut, ShieldCheck, User } from "lucide-react-native";
import { AppText, Button, Card, Screen, ScreenHeader } from "@/components/ui";
import { useAuthStore } from "@/stores/useAuthStore";
import { colors } from "@/constants/theme";

export default function OperatorProfileScreen() {
  const identity = useAuthStore((s) => s.operatorProfile);
  const signOut = useAuthStore((s) => s.signOut);

  return (
    <Screen scroll>
      <ScreenHeader icon={User} title="Profile" />

      <View className="gap-4 pb-8">
        <Card className="gap-3 border-2 border-border p-5">
          <View className="flex-row items-center justify-between gap-2">
            <AppText variant="subtitle">{identity?.displayName ?? "Operator"}</AppText>
            <View className="rounded-full border border-sky-300 bg-sky-100 px-2.5 py-0.5">
              <AppText variant="caption" className="font-sans-semibold text-sky-800">
                Operator
              </AppText>
            </View>
          </View>
          {identity?.email ? (
            <AppText variant="body" muted>
              {identity.email}
            </AppText>
          ) : null}
          {identity?.phone ? (
            <AppText variant="caption" muted>
              {identity.phone}
            </AppText>
          ) : null}
          <AppText variant="caption" className="mt-1 font-sans-semibold text-primary">
            {identity?.organizationName ?? "AgriGrid Yard"}
          </AppText>
        </Card>

        <Card className="gap-2 border border-border bg-surface p-4">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={18} color={colors.primary} />
            <AppText variant="label">Operator permissions</AppText>
          </View>
          <AppText variant="caption" muted>
            You can view your assigned work orders, start/pause/resume jobs, report machine
            breakdowns to the mechanic, log diesel, record meter readings and acres, and mark jobs
            complete. Billing, invoices, pricing, and admin controls are hidden.
          </AppText>
        </Card>

        <Button
          title="Sign out"
          variant="secondary"
          size="lg"
          onPress={() => void signOut()}
          className="mt-2"
        />
        <View className="items-center">
          <LogOut size={14} color={colors.muted} />
        </View>
      </View>
    </Screen>
  );
}
