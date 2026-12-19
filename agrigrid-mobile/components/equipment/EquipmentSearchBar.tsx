import { View, TextInput } from "react-native";
import { Search, Mic } from "lucide-react-native";
import { useRouter } from "expo-router";
import { IconButton } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import { colors } from "@/constants/theme";

type EquipmentSearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
};

export function EquipmentSearchBar({ value, onChangeText }: EquipmentSearchBarProps) {
  const copy = useCopy();
  const router = useRouter();

  return (
    <View className="flex-row items-center gap-3">
      <View className="relative flex-1 flex-row items-center">
        <Search
          size={20}
          color={colors.muted}
          style={{ position: "absolute", left: 16, zIndex: 1 }}
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={copy("searchEquipment")}
          placeholderTextColor={colors.muted}
          className="min-h-14 flex-1 rounded-2xl border-2 border-border bg-surface py-3.5 pl-12 pr-4 font-sans text-base text-foreground"
        />
      </View>
      <IconButton
        icon={Mic}
        size="lg"
        variant="primary"
        accessibilityLabel="Search by voice"
        onPress={() => router.push("/assistant")}
      />
    </View>
  );
}
