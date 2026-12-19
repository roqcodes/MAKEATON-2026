import { View, TextInput, Pressable } from "react-native";
import { Search, Mic } from "lucide-react-native";
import { useRouter } from "expo-router";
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
    <View className="flex-row items-center gap-2">
      <View className="relative flex-1 flex-row items-center">
        <Search
          size={20}
          color={colors.muted}
          style={{ position: "absolute", left: 14, zIndex: 1 }}
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={copy("searchEquipment")}
          placeholderTextColor={colors.muted}
          className="min-h-[52px] flex-1 rounded-full border border-border bg-surface py-3 pl-11 pr-4 font-sans text-base text-foreground"
        />
      </View>
      <Pressable
        onPress={() => router.push("/assistant")}
        accessibilityLabel="Search by voice"
        className="h-[52px] w-[52px] items-center justify-center rounded-full bg-primary active:opacity-90"
      >
        <Mic size={22} color={colors.primaryForeground} />
      </Pressable>
    </View>
  );
}