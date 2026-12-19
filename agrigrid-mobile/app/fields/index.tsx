import { useRouter } from "expo-router";
import { MapPin } from "lucide-react-native";
import { Screen, AppText, Button, Card, StateView, ScreenHeader, EmptyState } from "@/components/ui";
import { useFields } from "@/hooks/useFields";
import { useCopy } from "@/hooks/useCopy";
import { formatArea } from "@/lib/field-units";
import { useAppStore } from "@/stores/useAppStore";

export default function FieldsListScreen() {
  const router = useRouter();
  const copy = useCopy();
  const lang = useAppStore((s) => s.language);
  const { fields, loading, error, reload } = useFields();
  return (
    <Screen scroll>
      <ScreenHeader icon={MapPin} title={copy("myFarm")} />
      <Button title={copy("addField")} size="lg" className="mb-4" onPress={() => router.push("/fields/new")} />

      <StateView loading={loading} error={error} onRetry={reload}>
        {fields.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No fields registered"
            description="Add your first field with bigha or acre area."
            actionLabel={copy("addField")}
            onAction={() => router.push("/fields/new")}
            fill
          />
        ) : (
          fields.map((field) => (
            <Card key={field.id} className="mb-3" onPress={() => router.push(`/fields/${field.id}`)}>
              <AppText variant="subtitle">{field.label}</AppText>
              <AppText variant="caption" className="mt-1 tabular-nums">
                {field.cropName} · {formatArea(field.areaAcres, field.enteredBigha, lang)}
              </AppText>
            </Card>
          ))
        )}
      </StateView>
    </Screen>
  );
}