import type { Topic } from "@/entities/Meeting";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui";
import { DecisionBlock } from "./DecisionBlock";
import { TopicHeader } from "./TopicHeader";
import { TagList } from "./TagList";
import { useMeetingView } from "@/pages/MeetingDetailsPage/context";
import { cn } from "@/shared/lib/utils";

type TopicCardProps = {
  topic: Topic;
  meetingId: string;
};

export const TopicCard = ({ topic, meetingId }: TopicCardProps) => {
  const { setHighlightedSegmentId } = useMeetingView();
  const hasContent = topic.summary || topic.tags.length > 0;
  const hasFooter = topic.decisions.length > 0;
  const canNavigate = topic.transcriptSegmentIds.length > 0;

  const handleClick = () => {
    if (!canNavigate) return;
    setHighlightedSegmentId(topic.transcriptSegmentIds[0]);
    // Remove highlight after a delay
    setTimeout(() => setHighlightedSegmentId(null), 2000);
  };

  return (
    <Card
      className={cn({ "cursor-pointer hover:border-primary/50": canNavigate })}
      onClick={handleClick}
    >
      <CardHeader>
        <TopicHeader title={topic.title} />
      </CardHeader>
      {hasContent && (
        <CardContent className="space-y-4">
          {topic.summary && <p className="leading-relaxed">{topic.summary}</p>}
          {topic.tags.length > 0 && <TagList tags={topic.tags} />}
        </CardContent>
      )}
      {hasFooter && (
        <CardFooter className="flex-col items-start gap-4">
          {topic.decisions.map((decision) => (
            <DecisionBlock
              key={decision.id}
              decision={decision}
              topicId={topic.id}
              meetingId={meetingId}
            />
          ))}
        </CardFooter>
      )}
    </Card>
  );
};
