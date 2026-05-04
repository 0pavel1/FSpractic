import { z } from "zod";

// Schema for a decision block
const DecisionSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
  text: z.string(),
});

// Schema for a single topic
export const TopicSchema = z.object({
  id: z.string(),
  title: z.string(),
  timestamp: z.string(),
  summary: z.string(),
  tags: z.array(z.string()),
  decision: DecisionSchema.optional(),
});

// Schema for a meeting
export const MeetingSchema = z.object({
  id: z.string(),
  title: z.string(),
  date: z.string(),
  participantCount: z.number(),
  topicCount: z.number(),
});

// Type for a single topic
export type Topic = z.infer<typeof TopicSchema>;
export type Decision = z.infer<typeof DecisionSchema>;
export type Meeting = z.infer<typeof MeetingSchema>;
