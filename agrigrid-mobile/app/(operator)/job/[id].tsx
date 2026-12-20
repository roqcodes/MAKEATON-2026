import { useCallback, useState } from "react";
import { Alert, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Fuel, Pause, Play, Wrench } from "lucide-react-native";
import { AppText, Banner, Button, Card, Input, LoadingSkeleton, Screen, ScreenHeader } from "@/components/ui";
import {
  completeOperatorJob,
  listMyOperatorJobs,
  logOperatorFuel,
  pauseOperatorJob,
  resumeOperatorJob,
  startOperatorJob,
  type OperatorJob,
} from "@/lib/api/operator-jobs";
import { useAuthStore } from "@/stores/useAuthStore";

export default function OperatorJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const identity = useAuthStore((s) => s.operatorProfile);

  const [job, setJob] = useState<OperatorJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [meterStart, setMeterStart] = useState("");
  const [meterEnd, setMeterEnd] = useState("");
  const [acresWorked, setAcresWorked] = useState("");
  const [fuelLiters, setFuelLiters] = useState("20");
  const [farmerName, setFarmerName] = useState("");

  const load = useCallback(async () => {
    if (!identity || !id) return;
    const res = await listMyOperatorJobs(identity);
    if (res.ok) {
      const found = res.data.find((j) => j.id === id) ?? null;
      setJob(found);
      if (found) {
        if (found.meterStart != null) setMeterStart(String(found.meterStart));
        if (found.meterEnd != null) setMeterEnd(String(found.meterEnd));
        if (!acresWorked && found.areaAcres > 0) setAcresWorked(String(found.areaAcres));
        if (!farmerName) setFarmerName(found.customerName);
      }
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [identity, id, acresWorked, farmerName]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const runAction = async (fn: () => Promise<{ ok: true; data: unknown } | { ok: false; error: string }>, okMsg: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMessage(okMsg);
    await load();
  };

  if (loading) {
    return (
      <Screen scroll>
        <ScreenHeader icon={ArrowLeft} title="Job" />
        <LoadingSkeleton lines={5} />
      </Screen>
    );
  }

  if (!job || !identity) {
    return (
      <Screen scroll>
        <ScreenHeader icon={ArrowLeft} title="Job not found" />
        <Button title="Back to My Jobs" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const canStart = job.status === "assigned" || job.status === "scheduled" || job.status === "draft";
  const isRunning = job.status === "in_progress";
  const isPaused = job.status === "paused";
  const isDone = job.status === "completed" || job.status === "cancelled";

  return (
    <Screen scroll>
      <ScreenHeader icon={Wrench} title={job.workOrderNo} />

      <View className="gap-4 pb-10">
        {message ? <Banner title="Updated" message={message} /> : null}
        {error ? <Banner title="Error" message={error} /> : null}

        <Card className="gap-2 border-2 border-border p-4">
          <View className="flex-row items-center justify-between gap-2">
            <AppText variant="subtitle">{job.customerName}</AppText>
            <View
              className={`rounded-full border px-2.5 py-0.5 ${
                isDone
                  ? "border-emerald-300 bg-emerald-100"
                  : isPaused
                    ? "border-amber-300 bg-amber-100"
                    : isRunning
                      ? "border-sky-300 bg-sky-100"
                      : "border-border bg-muted"
              }`}
            >
              <AppText
                variant="caption"
                className={`capitalize font-sans-semibold ${
                  isDone
                    ? "text-emerald-800"
                    : isPaused
                      ? "text-amber-900"
                      : isRunning
                        ? "text-sky-800"
                        : "text-foreground"
                }`}
              >
                {job.status.replace("_", " ")}
              </AppText>
            </View>
          </View>
          <AppText variant="body" muted>
            {job.serviceName} · {job.machineName}
          </AppText>
          <AppText variant="caption" muted>
            {job.villageName ? `${job.villageName} · ` : ""}
            {job.fieldLabel} ({job.areaAcres} ac)
          </AppText>
        </Card>

        {canStart ? (
          <Card className="gap-3 p-4">
            <AppText variant="label">Start work order</AppText>
            <Input
              label="Start meter (engine hours)"
              keyboardType="decimal-pad"
              placeholder="e.g. 1250"
              value={meterStart}
              onChangeText={setMeterStart}
            />
            <Button
              title="Start job"
              size="lg"
              loading={busy}
              onPress={() =>
                void runAction(
                  () => startOperatorJob(identity, job, meterStart ? Number(meterStart) : undefined),
                  "Job started.",
                )
              }
            />
          </Card>
        ) : null}

        {isRunning ? (
          <Card className="gap-3 p-4">
            <AppText variant="label">Pause work</AppText>
            <View className="flex-row flex-wrap gap-2">
              <Button
                title="Rain"
                variant="secondary"
                size="sm"
                loading={busy}
                onPress={() => void runAction(() => pauseOperatorJob(identity, job, "rain"), "Paused for rain.")}
              />
              <Button
                title="Breakdown"
                variant="secondary"
                size="sm"
                loading={busy}
                onPress={() =>
                  Alert.alert(
                    "Report breakdown?",
                    "This pauses the job, marks the machine as broken down, and notifies the mechanic immediately.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Report & pause",
                        style: "destructive",
                        onPress: () =>
                          void runAction(
                            () => pauseOperatorJob(identity, job, "breakdown"),
                            "Breakdown reported to mechanic.",
                          ),
                      },
                    ],
                  )
                }
              />
              <Button
                title="Wait"
                variant="secondary"
                size="sm"
                loading={busy}
                onPress={() =>
                  void runAction(() => pauseOperatorJob(identity, job, "operator_wait"), "Paused (waiting).")
                }
              />
            </View>
            <View className="flex-row items-center gap-1.5">
              <Pause size={13} color="#64748b" />
              <AppText variant="caption" muted>
                Breakdown automatically alerts the mechanic workshop.
              </AppText>
            </View>
          </Card>
        ) : null}

        {isPaused ? (
          <Button
            title="Resume job"
            size="lg"
            loading={busy}
            onPress={() => void runAction(() => resumeOperatorJob(identity, job), "Job resumed.")}
          />
        ) : null}

        {!isDone ? (
          <>
            <Card className="gap-3 p-4">
              <View className="flex-row items-center gap-2">
                <Fuel size={16} color="#166534" />
                <AppText variant="label">Log diesel</AppText>
              </View>
              <Input
                label="Liters"
                keyboardType="decimal-pad"
                value={fuelLiters}
                onChangeText={setFuelLiters}
              />
              <Button
                title="Save diesel log"
                variant="secondary"
                loading={busy}
                onPress={() =>
                  void runAction(
                    () => logOperatorFuel(identity, job, Number(fuelLiters) || 0),
                    "Diesel logged.",
                  )
                }
              />
            </Card>

            <Card className="gap-3 p-4">
              <View className="flex-row items-center gap-2">
                <Play size={16} color="#166534" />
                <AppText variant="label">Complete job</AppText>
              </View>
              <Input
                label="End meter (engine hours)"
                keyboardType="decimal-pad"
                placeholder="Optional"
                value={meterEnd}
                onChangeText={setMeterEnd}
              />
              <Input
                label="Acres worked"
                keyboardType="decimal-pad"
                value={acresWorked}
                onChangeText={setAcresWorked}
              />
              <Input
                label="Farmer confirmation name"
                value={farmerName}
                onChangeText={setFarmerName}
              />
              <Button
                title="Mark complete"
                size="lg"
                loading={busy}
                onPress={() =>
                  void runAction(
                    () =>
                      completeOperatorJob(identity, job, {
                        meterEnd: meterEnd ? Number(meterEnd) : undefined,
                        acresWorked: Number(acresWorked) || job.areaAcres || 1,
                        farmerName: farmerName.trim() || job.customerName,
                      }),
                    "Job marked complete.",
                  )
                }
              />
            </Card>
          </>
        ) : null}

        <Button title="Back to My Jobs" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
