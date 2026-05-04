import { useUpdateDecisionMutation, type Decision } from "@/entities/Meeting";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";
import {
  Check,
  CircleCheck,
  CircleX,
  Hourglass,
  LoaderCircle,
  X,
} from "lucide-react";
import { useMeetingView } from "@/pages/MeetingDetailsPage";

type DecisionBlockProps = {
  decision: Decision;
  topicId: string;
  meetingId: string;
};

const statusConfig = {
  accepted: { Icon: CircleCheck, color: "text-green-600" },
  rejected: { Icon: CircleX, color: "text-red-600" },
  pending: { Icon: Hourglass, color: "text-amber-600" },
};

export const DecisionBlock = ({
  decision,
  topicId,
  meetingId,
}: DecisionBlockProps) => {
  const { mutate, isPending } = useUpdateDecisionMutation();
  const { canEdit } = useMeetingView();
  const handleVote = (status: "accepted" | "rejected") => {
    mutate({
      meetingId,
      topicId,
      decisionId: decision.id,
      status,
    });
  };
  const { Icon, color } = statusConfig[decision.status];
  const CurrentIcon = isPending ? LoaderCircle : Icon;
  const isDisabled = isPending || !canEdit;

  return (
    <div className="w-full rounded-lg bg-stone-50 p-3 border-t border-stone-200">
      <div className="flex items-start gap-3">
        <CurrentIcon
          className={cn("h-5 w-5 shrink-0", color, {
            "animate-spin": isPending,
          })}
        />
        <div className="flex-1">
          <p className="text-sm font-semibold text-stone-800">
            {decision.title}
          </p>
          <p className={cn("text-xs font-medium", color)}>
            Status:{" "}
            {decision.status.charAt(0).toUpperCase() + decision.status.slice(1)}
          </p>
        </div>
      </div>
      {decision.status === "pending" && (
        <div className="flex items-center gap-2 mt-3 pl-8">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleVote("accepted")}
            disabled={isDisabled}
            className="h-auto px-2 py-1"
          >
            <Check className="h-4 w-4 mr-1.5" />
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleVote("rejected")}
            disabled={isDisabled}
            className="h-auto px-2 py-1 text-red-600 hover:text-red-600 hover:bg-red-600/10"
          >
            <X className="h-4 w-4 mr-1.5" />
            Reject
          </Button>
        </div>
      )}
    </div>
  );
};
