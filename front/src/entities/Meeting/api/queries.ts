import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import * as api from "@/shared/api";
import { getPublicMeeting } from "@/shared/api";
import type { Meeting, Topic, MeetingFilters } from "@/entities/Meeting";
import { useNavigate } from "react-router-dom";

export const meetingKeys = {
  all: ["meetings"] as const,
  lists: () => [...meetingKeys.all, "list"] as const,
  list: (filters: MeetingFilters) => [...meetingKeys.lists(), filters] as const,
  details: () => [...meetingKeys.all, "detail"] as const,
  detail: (id: string) => [...meetingKeys.details(), id] as const,
};

export const useMeetingsQuery = (filters: MeetingFilters = {}) => {
  return useQuery({
    queryKey: meetingKeys.list(filters),
    queryFn: () => api.getMeetings(filters),
  });
};

type MeetingQueryOptions = Omit<
  UseQueryOptions<Meeting, Error>,
  "queryKey" | "queryFn"
>;

export const useMeetingDetailsQuery = (
  meetingId: string | undefined,
  options?: MeetingQueryOptions,
) => {
  return useQuery({
    queryKey: meetingKeys.detail(meetingId!),
    queryFn: () => api.getMeetingDetails(meetingId!),
    // 2. Включаем опцию `enabled` по умолчанию, но позволяем ее переопределить
    enabled: !!meetingId,
    refetchInterval: (query) => {
      const data = query.state.data as Meeting | undefined; // Уточняем тип
      if (data?.status === "PROCESSING" || data?.status === "PENDING") {
        return 5000;
      }
      return false;
    },
    // 3. Распространяем переданные опции. Они заменят дефолтные, если будут переданы.
    ...options,
  });
};

// --- И ИЗМЕНЕНИЯ ЗДЕСЬ ---
export const usePublicMeetingDetailsQuery = (
  meetingId: string | undefined,
  // 1. Точно так же добавляем второй аргумент
  options?: MeetingQueryOptions,
) => {
  return useQuery({
    queryKey: [...meetingKeys.detail(meetingId!), "public"],
    queryFn: () => getPublicMeeting(meetingId!),
    // 2. Включаем по умолчанию
    enabled: !!meetingId,
    // 3. Распространяем переданные опции
    ...options,
  });
};

export const useUpdateDecisionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.updateDecisionStatus,
    onSuccess: (updatedTopic, variables) => {
      queryClient.setQueryData(
        meetingKeys.detail(variables.meetingId),
        (oldData: Meeting | undefined) => {
          if (!oldData) return undefined;

          // Бекенд возвращает обновленный топик целиком.
          // Нам нужно найти старый топик в массиве и заменить его на новый.
          const topics = oldData.topics || [];
          const updatedTopics = topics.map((topic: Topic) =>
            topic.id === updatedTopic.id ? updatedTopic : topic,
          );

          return { ...oldData, topics: updatedTopics };
        },
      );
    },
  });
};

export const useCreateMeetingMutation = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Теперь принимаем File, а не string
  return useMutation({
    mutationFn: (file: File) => api.createMeeting(file),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.lists() });
      navigate(`/meetings/${data.id}`);
    },
  });
};

export const useDeleteMeetingMutation = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (meetingId: string) => api.deleteMeeting(meetingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.all });
      navigate("/");
    },
  });
};
