import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, UserRound } from "lucide-react-native";
import { AppText, IconButton } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";

type HomeGreetingHeaderProps = {
  firstName: string;
  village: string;
};

export function HomeGreetingHeader({ firstName, village }: HomeGreetingHeaderProps) {
  const router = useRouter();
  const copy = useCopy();

  return (
    <View className="mb-5 flex-row items-start justify-between">
      <View className="flex-1 pr-3">
        <AppText variant="caption" muted>
          {copy("greeting")}
        </AppText>
        <AppText variant="title" className="mt-0.5">
          {firstName}
        </AppText>
        <AppText variant="caption" className="mt-1">
          {village}
        </AppText>
      </View>
      <View className="flex-row gap-2">
        <IconButton
          icon={Bell}
          variant="default"
          accessibilityLabel="Notifications"
          onPress={() => {}}
        />
        <Pressable
          onPress={() => router.push("/profile")}
          accessibilityRole="button"
          accessibilityLabel="Profile"
          className="h-11 w-11 items-center justify-center rounded-full bg-primary"
        >
          <UserRound size={22} color={colors.primaryForeground} />
        </Pressable>
      </View>
    </View>
  );
}