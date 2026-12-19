import { useRouter } from "expo-router";
import { Screen, Button, Card, AppText } from "@/components/ui";
import { useFarmStore } from "@/stores/useFarmStore";
import { useCopy } from "@/hooks/useCopy";

export default function CropsListScreen() {
  const router = useRouter();
  const copy = useCopy();
  const seasons = useFarmStore((s) => s.seasons);
  const fields = useFarmStore((s) => s.fields);

  return (
    <Screen scroll>
      <Button title={copy("newSeason")} className="mb-4" onPress={() => router.push("/crops/new")} />
      {seasons.map((season) => {
        const field = fields.find((f) => f.id === season.fieldId);
        return (
          <Card key={season.id} className="mb-3" onPress={() => router.push(`/crops/${season.id}`)}>
            <AppText variant="subtitle">{season.title}</AppText>
            <AppText variant="caption" className="mt-1">
              {field?.label ?? "Field"} · {season.season}
            </AppText>
          </Card>
        );
      })}
    </Screen>
  );
}