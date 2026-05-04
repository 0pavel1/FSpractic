import { api } from "./base";

export interface AdviceResponse {
  id: number;
  text: string;
  source: string;
}

export const getAdvice = async (): Promise<AdviceResponse> => {
  const response = await api.get<AdviceResponse>("/external/advice");
  return response.data;
};
