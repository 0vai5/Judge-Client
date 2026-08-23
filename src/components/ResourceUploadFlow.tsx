import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  presignFiles,
  startTopicWithResources,
  uploadFileToS3,
} from "@/services/resource.service";
import {
  ACCEPTED_EXTENSIONS,
  type UploadStage,
} from "@/types/resource.types";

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
        files.map((f) => ({
          name: f.name,
          size: f.size,
          contentType: f.type,
        })),
      );

      await Promise.all(
        files.map((file, i) =>
          uploadFileToS3(file, presigned[i].presignedUrl),
        ),
      );

      setStage("processing");

      const result = await startTopicWithResources(
        presigned.map((p) => p.sourceId),
        note,
      );

      // Placeholder route — swap this once your live-session route exists.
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
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <p className="font-heading text-lg">
          {stage === "uploading" ? "Uploading your files" : "Reading through it"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {stage === "uploading"
            ? "Sending to storage — this stays on your device until it's done."
            : "Pulling out the topic and getting it ready to explain."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-8">
      <p className="font-heading text-lg">Nothing to revisit yet</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Upload something you're studying — notes, a chapter, a handout — and
        we'll turn it into your first topic.
      </p>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS}
        onChange={handleFilesPicked}
        className="hidden"
      />

      <div className="mt-6 flex flex-col gap-3">
        <Button
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="w-fit"
        >
          {files.length > 0 ? "Change files" : "Choose files"}
        </Button>

        {files.length > 0 && (
          <ul className="text-sm text-muted-foreground">
            {files.map((f) => (
              <li key={f.name}>{f.name}</li>
            ))}
          </ul>
        )}

        {files.length > 0 && (
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What do you already know about this? (optional — helps set the starting point)"
            rows={3}
            className="rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        )}

        {stage === "error" && (
          <p className="text-sm text-destructive">{errorMessage}</p>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleSubmit}
            disabled={files.length === 0}
            className="w-fit"
          >
            {stage === "error" ? "Try again" : "Start this topic"}
          </Button>
          {files.length > 0 && (
            <Button variant="ghost" onClick={reset} className="w-fit">
              Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResourceUploadFlow;