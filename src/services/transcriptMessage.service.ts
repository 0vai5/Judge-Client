import api from "@/lib/axios";

export interface TranscriptMessageRecord {
  id: string;
  sessionId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export const postTranscriptMessage = async (
  sessionId: string,
  role: "user" | "assistant",
  content: string,
): Promise<TranscriptMessageRecord> => {
  const { data } = await api.post(`/transcriptMessages/session/${sessionId}`, {
    role,
    content,
  });
  return data.data.message as TranscriptMessageRecord;
};

export const getSessionMessages = async (
  sessionId: string,
): Promise<TranscriptMessageRecord[]> => {
  const { data } = await api.get(`/transcriptMessages/session/${sessionId}`);
  return data.data.messages as TranscriptMessageRecord[];
};