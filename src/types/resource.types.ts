export interface FileMeta {
  name: string;
  size: number;
  contentType: string;
}

export interface PresignedSource {
  sourceId: string;
  presignedUrl: string;
  s3Key: string;
}

export interface StartTopicResult {
  topic: {
    id: string;
    title: string;
    subject: string;
  };
  session: {
    id: string;
  };
  message: {
    id: string;
    content: string;
  };
}

export type UploadStage = "idle" | "uploading" | "processing" | "error";

export const ACCEPTED_MIME_TYPES = [
  "text/plain",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ACCEPTED_EXTENSIONS = ".txt,.pdf,.docx";