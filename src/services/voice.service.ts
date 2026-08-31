import api from "@/lib/axios";

interface VoiceTokenResponse {
  token: string;
}

export const getVoiceToken = async (sessionId: string): Promise<VoiceTokenResponse> => {
  const { data } = await api.post("/voice/token", { sessionId });
  return data.data as VoiceTokenResponse;
};