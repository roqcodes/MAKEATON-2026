import { View } from "react-native";
import { useRouter } from "expo-router";
import { Sprout } from "lucide-react-native";
import { Screen, Button, Card, AppText, ScreenHeader, StateView, EmptyState } from "@/components/ui";
import { useSeasons } from "@/hooks/useSeasons";
import { useFields } from "@/hooks/useFields";
import { useCopy } from "@/hooks/useCopy";
import { seasonProgress } from "@/lib/farm-utils";

export default function CropsListScreen() {
  const router = useRouter();
  const copy = useCopy();
  const { seasons, loading, error, reload } = useSeasons();
  const { fields } = useFields();

  const active = seasons.filter((s) => s.status === "active");
  const completed = seasons.filter((s) => s.status !== "active");

  return (
    <Screen scroll>
      <ScreenHeader icon={Sprout} title={copy("cropSeasons")} />
      <Button title={copy("newSeason")} size="lg" className="mb-5" onPress={() => router.push("/crops/new")} />

      <StateView loading={loading} error={error} onRetry={reload}>
        {seasons.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title="No seasons yet"
            description="Plan machinery by crop stage."
            actionLabel={copy("newSeason")}
            onAction={() => router.push("/crops/new")}
            fill
          />
        ) : (
          <>
            {active.length > 0 ? (
              <>
                <AppText variant="label" className="mb-3">
                  Active
                </AppText>
                {active.map((season) => (
                  <SeasonCard key={season.id} season={season} fieldLabel={fields.find((f) => f.id === season.fieldId)?.label} onPress={() => router.push(`/crops/${season.id}`)} />
                ))}
              </>
            ) : null}
            {completed.length > 0 ? (
              <>
                <AppText variant="label" className="mb-3 mt-4">
                  Completed
                </AppText>
                {completed.map((season) => (
                  <SeasonCard key={season.id} season={season} fieldLabel={fields.find((f) => f.id === season.fieldId)?.label} onPress={() => router.push(`/crops/${season.id}`)} />
                ))}
              </>
            ) : null}
          </>
        )}
      </StateView>
    </Screen>
  );
}

function SeasonCard({
  season,
  fieldLabel,
  onPress,
}: {
  season: { id: string; title: string; crop: string; season: string; stages: { title: string; status: string }[] };
  fieldLabel?: string;
  onPress: () => void;
}) {
  const progress = seasonProgress(season as never);
  const current = season.stages.find((s) => s.status === "current");
  return (
    <Card className="mb-3" onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <AppText variant="subtitle">{season.title}</AppText>
        <AppText variant="caption" muted>
          {progress}%
        </AppText>
      </View>
      <AppText variant="caption" className="mt-1">
        {fieldLabel ?? "Field"} · {season.season} · {season.crop}
      </AppText>
      {current ? (
        <AppText variant="caption" className="mt-2 text-primary">
          Now: {current.title}
        </AppText>
      ) : null}
    </Card>
  );
}