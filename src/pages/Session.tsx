import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useGeminiLive } from "@/hooks/useGeminiLive";
import { getSessionById, type SessionRecord } from "@/services/session.service";
import { getTopicById, type TopicRecord } from "@/services/topic.service";
import {
  postTranscriptMessage,
  getSessionMessages,
} from "@/services/transcriptMessage.service";
import { postAiQuestion } from "@/services/aiQuestions.service";
import { Button } from "@/components/ui/button";
import VoiceOrb from "@/components/session/VoiceOrb";
import TranscriptFeed from "@/components/session/TranscriptFeed";

interface TranscriptEntry {
  role: "user" | "assistant";
  content: string;
}

const Session = () => {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SessionRecord | null>(null);
  const [topic, setTopic] = useState<TopicRecord | null>(null);
  const [loadError, setLoadError] = useState("");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const loggedQuestionCountRef = useRef(0);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const sessionData = await getSessionById(id);
        const topicData = await getTopicById(sessionData.topicId);
        setSession(sessionData);
        setTopic(topicData);

        if (sessionData.status !== "active") {
          const messages = await getSessionMessages(id);
          setTranscript(
            messages.map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content })),
          );
        }
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Couldn't load this session.",
        );
      }
    })();
  }, [id]);

  const handleTurnComplete = async (role: "user" | "assistant", content: string) => {
    setTranscript((prev) => [...prev, { role, content }]);
    if (!id) return;
    try {
      await postTranscriptMessage(id, role, content);
    } catch (err) {
      console.error("Failed to persist transcript message:", err);
    }
  };

  const { status, isSpeaking, clarifyingQuestions, startSession, stopSession } =
    useGeminiLive(id ?? "", handleTurnComplete);

  useEffect(() => {
    if (!id) return;
    const newOnes = clarifyingQuestions.slice(loggedQuestionCountRef.current);
    if (newOnes.length === 0) return;

    loggedQuestionCountRef.current = clarifyingQuestions.length;
    newOnes.forEach((q) => {
      postAiQuestion(id, q).catch((err) =>
        console.error("Failed to persist ai question:", err),
      );
    });
  }, [clarifyingQuestions, id]);

  if (loadError) {
    return (
      <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center px-4 text-center">
        <p className="font-heading text-lg">This session isn't loading</p>
        <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  if (!topic || !session) {
    return (
      <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center px-4 text-center">
        <p className="text-sm text-muted-foreground">Setting things up…</p>
      </div>
    );
  }

  // Ended sessions are read-only — just the conversation, no orb or controls.
  if (session.status !== "active") {
    return (
      <div className="mx-auto flex h-full max-w-xl flex-col overflow-hidden px-4 py-6">
        <div className="shrink-0 flex items-center justify-between">
          <div>
            <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
              {topic.subject}
            </span>
            <h1 className="mt-2 font-heading text-xl">{topic.title}</h1>
          </div>
          <Link to="/app" className="text-sm text-muted-foreground hover:text-foreground">
            Back
          </Link>
        </div>

        <div className="mt-6 min-h-0 flex-1">
          <TranscriptFeed entries={transcript} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col overflow-hidden px-4 py-6">
      <div className="shrink-0 text-center">
        <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
          {topic.subject}
        </span>
        <h1 className="mt-2 font-heading text-xl">{topic.title}</h1>
      </div>

      <div className="flex shrink-0 flex-col items-center py-6">
        <VoiceOrb status={status} isSpeaking={isSpeaking} />

        <div className="mt-6 flex gap-3">
          <Button
            onClick={startSession}
            disabled={status === "connected" || status === "connecting"}
          >
            {status === "idle" ? "Start explaining" : "Restart"}
          </Button>
          <Button variant="outline" onClick={stopSession} disabled={status !== "connected"}>
            End session
          </Button>
        </div>
      </div>

      {clarifyingQuestions.length > 0 && (
        <div className="shrink-0 flex flex-col gap-2 pb-4">
          {clarifyingQuestions.slice(-2).map((q, i) => (
            <div
              key={`${q.concept}-${i}`}
              className="rounded-xl border-l-2 border-signal-gap bg-signal-gap/5 px-3 py-2 text-sm"
            >
              <span className="font-mono text-[10px] text-signal-gap">{q.subject}</span>
              <p className="mt-0.5">{q.question}</p>
            </div>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 pb-2">
        <TranscriptFeed entries={transcript} />
      </div>
    </div>
  );
};

export default Session;