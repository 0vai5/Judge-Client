import api from "@/lib/axios";

export interface AiQuestionInput {
  subject: string;
  concept: string;
  question: string;
}

export const postAiQuestion = async (
  sessionId: string,
  data: AiQuestionInput,
): Promise<void> => {
  await api.post(`/aiQuestions/session/${sessionId}`, data);
};