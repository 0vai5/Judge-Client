interface TranscriptEntry {
  role: "user" | "assistant";
  content: string;
}

interface TranscriptFeedProps {
  entries: TranscriptEntry[];
}

const TranscriptFeed = ({ entries }: TranscriptFeedProps) => {
  if (entries.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Start talking — your explanation will show up here as you go.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {entries.map((entry, i) => (
        <div
          key={i}
          className={
            entry.role === "user"
              ? "self-end rounded-xl bg-primary/10 px-3 py-2 text-sm"
              : "self-start rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground"
          }
        >
          <span className="mr-2 font-mono text-[10px] text-muted-foreground">
            {entry.role === "user" ? "you" : "student"}
          </span>
          {entry.content}
        </div>
      ))}
    </div>
  );
};

export default TranscriptFeed;