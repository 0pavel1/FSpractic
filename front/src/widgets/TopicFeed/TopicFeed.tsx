import { TopicCard } from "@/entities/Topic";
import type { Topic } from "@/entities/Meeting";
import { ListCollapse } from "lucide-react";

type TopicFeedProps = {
  topics: Topic[];
  meetingId: string;
};

export const TopicFeed = ({ topics, meetingId }: TopicFeedProps) => {
  if (topics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-foreground/20 p-12 text-center">
        <ListCollapse className="h-10 w-10 text-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No Topics Identified</h3>
        <p className="mt-2 text-sm text-foreground/60">
          The analysis did not identify any distinct topics for this meeting.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Discussion Topics</h2>
      {topics.map((topic) => (
        <TopicCard key={topic.id} topic={topic} meetingId={meetingId} />
      ))}
    </section>
  );
};
