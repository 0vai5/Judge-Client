import { cn } from "@/lib/utils";
import type { GeminiLiveStatus } from "@/hooks/useGeminiLive";

interface VoiceOrbProps {
  status: GeminiLiveStatus;
  isSpeaking: boolean;
}

const VoiceOrb = ({ status, isSpeaking }: VoiceOrbProps) => {
  const isConnected = status === "connected";

  return (
    <div className="relative flex h-56 w-56 items-center justify-center">
      {isConnected && (
        <span
          className={cn(
            "absolute inset-0 rounded-full bg-primary/20 transition-transform duration-700",
            isSpeaking ? "scale-110 animate-pulse" : "scale-100",
          )}
        />
      )}
      <div
        className={cn(
          "relative flex h-40 w-40 items-center justify-center rounded-full border transition-all duration-500",
          status === "connecting" && "border-border bg-muted animate-pulse",
          status === "connected" &&
            (isSpeaking
              ? "border-primary bg-primary/10 shadow-[0_0_40px_-8px] shadow-primary"
              : "border-primary/40 bg-card"),
          (status === "idle" || status === "closed") &&
            "border-border bg-card",
          status === "error" && "border-destructive bg-destructive/10",
        )}
      >
        <span className="font-heading text-sm text-muted-foreground">
          {status === "idle" && "Ready"}
          {status === "connecting" && "Connecting…"}
          {status === "connected" && (isSpeaking ? "Speaking" : "Listening")}
          {status === "error" && "Disconnected"}
          {status === "closed" && "Ended"}
        </span>
      </div>
    </div>
  );
};

export default VoiceOrb;