import { useEffect, useRef } from "react";

interface TranscriptEntry {
  role: "user" | "assistant";
  content: string;
}

interface TranscriptFeedProps {
  entries: TranscriptEntry[];
}

const TranscriptFeed = ({ entries }: TranscriptFeedProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries.length]);

  if (entries.length === 0) {
    return (
      <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
        Start talking — your explanation shows up here as you go.
      </p>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto pr-1">
      {entries.map((entry, i) => (
        <div
          key={i}
          className={
            entry.role === "user"
              ? "max-w-[85%] self-end rounded-2xl rounded-br-sm bg-primary/10 px-3 py-2 text-sm"
              : "max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm text-muted-foreground"
          }
        >
          {entry.content}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
};

export default TranscriptFeed;