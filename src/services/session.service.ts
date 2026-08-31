import api from "@/lib/axios";

export interface SessionRecord {
  id: string;
  userId: string;
  topicId: string;
  status: "active" | "completed" | "abandoned";
  startedAt: string;
  endedAt: string | null;
}

export const getSessionById = async (id: string): Promise<SessionRecord> => {
  const { data } = await api.get(`/session/${id}`);
  return data.data.session as SessionRecord;
};