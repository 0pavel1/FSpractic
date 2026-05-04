import { z } from "zod";

export const SpeakerSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type Speaker = z.infer<typeof SpeakerSchema>;

export const TranscriptSegmentSchema = z.object({
  id: z.string(),
  speakerId: z.string(),
  text: z.string(),
  startTime: z.number(),
  endTime: z.number(),
});
export type TranscriptSegment = z.infer<typeof TranscriptSegmentSchema>;

export const DecisionSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(["accepted", "rejected", "pending"]),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const TopicSchema = z.object({
  id: z.string(),
  title: z.string(),
  tags: z.array(z.string()),
  decisions: z.array(DecisionSchema),
  summary: z.string().optional(),
  transcriptSegmentIds: z.array(z.string()),
});
export type Topic = z.infer<typeof TopicSchema>;

export const MeetingSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  createdAt: z.string().datetime(),
  status: z.string().optional(), // Делаем более гибким, так как бекенд возвращает строки
  audioUrl: z.string().url().optional(),
  isPublic: z.boolean().optional(),
  participants: z.array(SpeakerSchema).optional(),
  topics: z.array(TopicSchema).optional(),
  transcript: z.array(TranscriptSegmentSchema).optional(),
  summary: z.string().optional().nullable(),
});
export type Meeting = z.infer<typeof MeetingSchema>;

export type MeetingFilters = {
  skip?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export type MeetingPaginationResponse = {
  items: Meeting[];
  total: number;
  skip: number;
  limit: number;
};
