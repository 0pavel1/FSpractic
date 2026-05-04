import { api } from "./base";
import type { 
  Meeting, 
  Topic, 
  MeetingFilters, 
  MeetingPaginationResponse 
} from "@/entities/Meeting";

export const meetingsApi = {
  getList: async (filters: MeetingFilters = {}) => {
    const { data } = await api.get<MeetingPaginationResponse>("/meetings/", {
      params: filters,
    });
    return data;
  },

  getDetails: async (id: string) => {
    const { data } = await api.get<Meeting>(`/meetings/${id}`);
    return data;
  },

  create: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    // Важно: не ставим Content-Type вручную, axios сам поставит multipart/form-data boundary
    const { data } = await api.post<Meeting>("/meetings/", formData);
    return data;
  },

  delete: async (id: string) => {
    await api.delete(`/meetings/${id}`);
    return { id };
  },

  updateDecision: async ({
    meetingId,
    topicId,
    decisionId,
    status,
  }: {
    meetingId: string;
    topicId: string;
    decisionId: string;
    status: "accepted" | "rejected" | "pending";
  }) => {
    const { data } = await api.patch<Topic>(
      `/meetings/${meetingId}/topics/${topicId}/decisions/${decisionId}`,
      { status },
    );
    return data;
  },
  toggleSharing: async (meetingId: string, isPublic: boolean) => {
    const { data } = await api.patch<Meeting>(`/meetings/${meetingId}/share`, {
      isPublic,
    });
    return data;
  },

  getPublicMeeting: async (meetingId: string) => {
    const { data } = await api.get<Meeting>(`/meetings/public/${meetingId}`);
    return data;
  },
};
