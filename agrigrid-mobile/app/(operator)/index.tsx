import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ClipboardList, MapPin, Tractor } from "lucide-react-native";
import { AppText, Card, EmptyState, LoadingSkeleton, Screen, ScreenHeader } from "@/components/ui";
import { listMyOperatorJobs, type OperatorJob } from "@/lib/api/operator-jobs";
import { useAuthStore } from "@/stores/useAuthStore";
import { colors } from "@/constants/theme";

function statusClass(status: OperatorJob["status"]): { wrap: string; text: string } {
  if (status === "completed") return { wrap: "bg-emerald-100 border-emerald-300", text: "text-emerald-800" };
  if (status === "in_progress") return { wrap: "bg-sky-100 border-sky-300", text: "text-sky-800" };
  if (status === "paused") return { wrap: "bg-amber-100 border-amber-300", text: "text-amber-900" };
  if (status === "disputed" || status === "cancelled") return { wrap: "bg-red-100 border-red-300", text: "text-red-800" };
  return { wrap: "bg-muted border-border", text: "text-foreground" };
}

export default function OperatorJobsScreen() {
  const router = useRouter();
  const identity = useAuthStore((s) => s.operatorProfile);
  const [jobs, setJobs] = useState<OperatorJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!identity) return;
    const res = await listMyOperatorJobs(identity);
    if (res.ok) {
      setJobs(res.data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [identity]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const activeCount = jobs.filter(
    (j) => j.status === "assigned" || j.status === "scheduled" || j.status === "in_progress" || j.status === "paused",
  ).length;
  const doneCount = jobs.filter((j) => j.status === "completed").length;

  return (
    <Screen scroll refreshing={refreshing} onRefresh={onRefresh}>
      <ScreenHeader
        icon={ClipboardList}
        title="My Jobs"
        kpis={[
          { label: "Active", value: String(activeCount) },
          { label: "Done", value: String(doneCount) },
        ]}
      />

      <View className="gap-4 pb-8">
        {error ? (
          <Card className="border-red-300 bg-red-50 p-4">
            <AppText variant="body" className="text-red-700">
              {error}
            </AppText>
          </Card>
        ) : null}

        {loading ? (
          <LoadingSkeleton lines={4} />
        ) : !identity?.operatorId ? (
          <EmptyState
            icon={Tractor}
            title="Account not linked to roster"
            description="Ask your yard manager to link your staff profile to an operator record."
            fill
          />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No jobs assigned"
            description="Assigned field work orders from the yard will appear here."
            fill
          />
        ) : (
          jobs.map((job) => {
            const st = statusClass(job.status);
            return (
              <Pressable
                key={job.id}
                onPress={() => router.push({ pathname: "/(operator)/job/[id]", params: { id: job.id } })}
                className="active:opacity-90"
              >
                <Card className="gap-3 border-2 border-border p-4">
                  <View className="flex-row items-center justify-between gap-2">
                    <AppText variant="caption" className="font-sans-semibold text-muted-foreground">
                      {job.workOrderNo}
                    </AppText>
                    <View className={`rounded-full border px-2.5 py-0.5 ${st.wrap}`}>
                      <AppText variant="caption" className={`capitalize font-sans-semibold ${st.text}`}>
                        {job.status.replace("_", " ")}
                      </AppText>
                    </View>
                  </View>

                  <View>
                    <AppText variant="subtitle">{job.customerName}</AppText>
                    <AppText variant="caption" muted className="mt-0.5">
                      {job.serviceName} · {job.areaAcres} ac
                    </AppText>
                  </View>

                  <View className="flex-row flex-wrap items-center gap-4 pt-1">
                    <View className="flex-row items-center gap-1.5">
                      <Tractor size={14} color={colors.primary} />
                      <AppText variant="caption">{job.machineName}</AppText>
                    </View>
                    {job.villageName ? (
                      <View className="flex-row items-center gap-1.5">
                        <MapPin size={14} color={colors.muted} />
                        <AppText variant="caption" muted>
                          {job.villageName}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          })
        )}
      </View>
    </Screen>
  );
}
