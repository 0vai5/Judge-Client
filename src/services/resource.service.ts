// NOTE: adjust this import to wherever axios.ts actually lives in your tree
// (e.g. "@/lib/axios" or "@/api/axios") — I don't have that path from what you sent.
import api from "@/lib/axios";
import type {
  FileMeta,
  PresignedSource,
  StartTopicResult,
} from "@/types/resource.types";

export const presignFiles = async (
  files: FileMeta[],
): Promise<PresignedSource[]> => {
  const { data } = await api.post("/upload/presign", { files });
  return data.data.sources as PresignedSource[];
};

export const uploadFileToS3 = async (
  file: File,
  presignedUrl: string,
): Promise<void> => {
  const res = await fetch(presignedUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Upload to storage failed (${res.status})`);
  }
};

export const startTopicWithResources = async (
  sourceIds: string[],
  userMessage: string,
): Promise<StartTopicResult> => {
  const { data } = await api.post("/topic/start-with-resources", {
    sourceIds,
    userMessage,
  });
  return data.data as StartTopicResult;
};