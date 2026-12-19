import { useRouter } from "expo-router";
import { Bell, Home, UserRound } from "lucide-react-native";
import { ScreenHeader, IconButton } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import { View } from "react-native";

type HomeGreetingHeaderProps = {
  firstName: string;
};

export function HomeGreetingHeader({ firstName }: HomeGreetingHeaderProps) {
  const router = useRouter();
  const copy = useCopy();

  return (
    <ScreenHeader
      icon={Home}
      step={copy("greeting")}
      title={firstName}
      trailing={
        <View className="flex-row items-center gap-2.5">
          <IconButton
            icon={Bell}
            variant="default"
            accessibilityLabel="Notifications"
            onPress={() => {}}
          />
          <IconButton
            icon={UserRound}
            variant="tinted"
            accessibilityLabel="Profile"
            onPress={() => router.push("/profile")}
          />
        </View>
      }
    />
  );
}