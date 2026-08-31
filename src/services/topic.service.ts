import api from "@/lib/axios";

export interface TopicRecord {
  id: string;
  userId: string;
  title: string;
  subject: string;
}

export const getTopicById = async (id: string): Promise<TopicRecord> => {
  const { data } = await api.get(`/topic/${id}`);
  return data.data.topic as TopicRecord;
};