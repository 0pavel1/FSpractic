import type { TranscriptSegment, Speaker } from "@/entities/Meeting";
import { useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { useMeetingView } from "@/pages/MeetingDetailsPage/context";
import { cn } from "@/shared/lib/utils";

import { useAudio } from "@/app/providers";

type TranscriptionViewProps = {
  transcript: TranscriptSegment[];

  participants: Speaker[];
};

export const TranscriptionView = ({
  transcript,

  participants,
}: TranscriptionViewProps) => {
  const { highlightedSegmentId } = useMeetingView();

  const { seek } = useAudio();

  const speakerMap = useMemo(() => {
    return new Map(participants.map((p) => [p.id, p.name]));
  }, [participants]);

  useEffect(() => {
    if (highlightedSegmentId) {
      const element = document.getElementById(highlightedSegmentId);

      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [highlightedSegmentId]);

  const formatTime = (seconds: number) => {
    const floorSeconds = Math.floor(seconds);

    const min = Math.floor(floorSeconds / 60)

      .toString()

      .padStart(2, "0");

    const sec = (floorSeconds % 60).toString().padStart(2, "0");

    return `${min}:${sec}`;
  };

  if (transcript.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Full Transcript</CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-stone-500 text-center py-8">
            No transcript available for this meeting.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Full Transcript</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 max-h-[70vh] overflow-y-auto">
        {transcript.map((segment) => (
          <div
            key={segment.id}
            id={segment.id}
            className={cn("flex gap-4 rounded-md p-2 -mx-2 transition-colors", {
              "bg-amber-100": segment.id === highlightedSegmentId,
            })}
          >
            <button
              className="font-mono text-sm text-stone-500 pt-0.5 hover:text-accent"
              onClick={() => seek(segment.startTime)}
            >
              {formatTime(segment.startTime)}
            </button>

            <div className="flex-1">
              <p className="font-semibold text-stone-800">
                {speakerMap.get(segment.speakerId) ?? "Unknown Speaker"}
              </p>

              <p className="text-stone-700">{segment.text}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
