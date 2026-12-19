import { View } from "react-native";
import { CheckCircle2, Circle, Truck } from "lucide-react-native";
import { AppText } from "@/components/ui";
import type { BookingTimelineStep, TimelineStepKey } from "@/lib/booking-types";
import { useCopy } from "@/hooks/useCopy";
import type { CopyKey } from "@/constants/i18n";
import { colors } from "@/constants/theme";
import { cn } from "@/lib/utils";

const stepCopyKey: Record<TimelineStepKey, CopyKey> = {
  booking_confirmed: "timelineConfirmed",
  driver_en_route: "timelineEnRoute",
  work_on_field: "timelineOnField",
  done_and_payment: "timelineDonePay",
};

type BookingTimelineProps = {
  steps: BookingTimelineStep[];
  className?: string;
};

function StepIcon({ stepKey, state }: { stepKey: TimelineStepKey; state: BookingTimelineStep["state"] }) {
  const active = state === "done" || state === "current";
  const color =
    state === "done"
      ? colors.primary
      : state === "current"
        ? colors.info
        : colors.border;

  if (stepKey === "driver_en_route" && active) {
    return <Truck size={22} color={color} />;
  }
  if (state === "done" || (state === "current" && stepKey === "booking_confirmed")) {
    return <CheckCircle2 size={22} color={color} />;
  }
  return <Circle size={22} color={color} />;
}

export function BookingTimeline({ steps, className }: BookingTimelineProps) {
  const copy = useCopy();

  return (
    <View className={cn("gap-3.5", className)}>
      {steps.map((step) => {
        const emphasized = step.state === "done" || step.state === "current";
        return (
          <View key={step.key} className="flex-row items-center gap-3">
            <StepIcon stepKey={step.key} state={step.state} />
            <AppText
              variant={emphasized ? "label" : "body"}
              className={cn(!emphasized && "text-muted")}
            >
              {copy(stepCopyKey[step.key])}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}