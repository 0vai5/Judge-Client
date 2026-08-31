import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, UploadSimple } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  presignFiles,
  startTopicWithResources,
  uploadFileToS3,
} from "@/services/resource.service";
import { ACCEPTED_EXTENSIONS, type UploadStage } from "@/types/resource.types";

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const ResourceUploadFlow = () => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [stage, setStage] = useState<UploadStage>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleFilesPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    setFiles(picked);
    setStage("idle");
    setErrorMessage("");
  };

  const reset = () => {
    setFiles([]);
    setNote("");
    setStage("idle");
    setErrorMessage("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (files.length === 0) return;

    try {
      setStage("uploading");

      const presigned = await presignFiles(
        files.map((f) => ({ name: f.name, size: f.size, contentType: f.type })),
      );

      await Promise.all(
        files.map((file, i) => uploadFileToS3(file, presigned[i].presignedUrl)),
      );

      setStage("processing");

      const result = await startTopicWithResources(
        presigned.map((p) => p.sourceId),
        note,
      );

      navigate(`/app/session/${result.session.id}`);
    } catch (err) {
      setStage("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong while setting up your topic.",
      );
    }
  };

  if (stage === "uploading" || stage === "processing") {
    return (
      <div className="rounded-2xl border border-border bg-card px-8 py-12 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
        <p className="mt-4 font-heading text-lg">
          {stage === "uploading" ? "Uploading your files" : "Reading through it"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {stage === "uploading"
            ? "Sending to storage — stays on your device until it's done."
            : "Pulling out the topic and getting it ready to explain."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS}
        onChange={handleFilesPicked}
        className="hidden"
      />

      {files.length === 0 ? (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center gap-3 rounded-xl border border-dashed border-border py-12 text-center transition-colors hover:border-primary/50 hover:bg-muted/50"
        >
          <UploadSimple className="h-6 w-6 text-muted-foreground" />
          <span className="text-sm">
            <span className="text-primary">Choose files</span>{" "}
            <span className="text-muted-foreground">
              — notes, a chapter, a handout
            </span>
          </span>
        </button>
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-2">
            {files.map((f) => (
              <li
                key={f.name}
                className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm"
              >
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{f.name}</span>
                <span className="text-xs text-muted-foreground">
                  {formatSize(f.size)}
                </span>
              </li>
            ))}
          </ul>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What do you already know about this? (optional — helps set the starting point)"
            rows={3}
            className="rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />

          {stage === "error" && (
            <p className="text-sm text-destructive">{errorMessage}</p>
          )}

          <div className="flex gap-2">
            <Button onClick={handleSubmit} className="w-fit">
              {stage === "error" ? "Try again" : "Start this topic"}
            </Button>
            <Button variant="ghost" onClick={reset} className="w-fit">
              Clear
            </Button>
            <Button
              variant="ghost"
              onClick={() => inputRef.current?.click()}
              className="w-fit"
            >
              Add more
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourceUploadFlow;