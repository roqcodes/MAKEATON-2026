import { useCallback, useMemo, useRef, useState, type ComponentProps } from "react";
import { Pressable, View } from "react-native";
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/constants/theme";

export type SearchSelectOption = {
  id: string;
  label: string;
};

type SearchSelectSheetProps = {
  title: string;
  searchPlaceholder: string;
  options: SearchSelectOption[];
  selectedId?: string;
  onSelect: (option: SearchSelectOption) => void;
  sheetRef: React.RefObject<BottomSheetModal | null>;
};

export function SearchSelectSheet({
  title,
  searchPlaceholder,
  options,
  selectedId,
  onSelect,
  sheetRef,
}: SearchSelectSheetProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const snapPoints = useMemo(() => ["72%"], []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const renderBackdrop = useCallback(
    (props: ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    [],
  );

  const close = () => {
    setQuery("");
    sheetRef.current?.dismiss();
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onDismiss={() => setQuery("")}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
    >
      <View className="border-b border-border px-5 pb-3 pt-1">
        <AppText variant="subtitle">{title}</AppText>
        <BottomSheetTextInput
          value={query}
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          placeholderTextColor={colors.muted}
          className="mt-3 min-h-12 rounded-2xl border-2 border-border bg-surface px-4 font-sans text-base text-foreground"
          autoCorrect={false}
          autoCapitalize="words"
        />
      </View>
      <BottomSheetFlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingHorizontal: 12 }}
        ListEmptyComponent={
          <AppText variant="body" muted className="px-3 py-6 text-center">
            No matches
          </AppText>
        }
        renderItem={({ item }) => {
          const selected = item.id === selectedId;
          return (
            <Pressable
              onPress={() => {
                onSelect(item);
                close();
              }}
              className="rounded-2xl px-3 py-3.5 active:bg-background"
            >
              <AppText variant="label" className={selected ? "text-primary" : undefined}>
                {item.label}
              </AppText>
            </Pressable>
          );
        }}
      />
    </BottomSheetModal>
  );
}

export function useSearchSelectSheetRef() {
  return useRef<BottomSheetModal>(null);
}