import { useCallback, useRef, useState } from "react";
import {
  GoogleGenAI,
  Modality,
  LiveServerMessage,
  Session,
  type FunctionCall,
  Type,
} from "@google/genai";
import { getVoiceToken } from "@/services/voice.service";

const GEMINI_LIVE_MODEL = "gemini-3.1-flash-live-preview";

export interface ClarifyingQuestion {
  subject: string;
  concept: string;
  question: string;
}

function isClarifyingQuestionArgs(value: unknown): value is ClarifyingQuestion {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.subject === "string" &&
    typeof v.concept === "string" &&
    typeof v.question === "string"
  );
}

const askClarifyingQuestionTool = {
  functionDeclarations: [
    {
      name: "ask_clarifying_question",
      description:
        "Call this when the student's explanation is vague, skips a step, or glosses over something important.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
            description: "math | physics | chemistry | biology | general",
          },
          concept: {
            type: Type.STRING,
            description: "The specific concept being questioned",
          },
          question: {
            type: Type.STRING,
            description: "The follow-up question to ask out loud",
          },
        },
        required: ["subject", "concept", "question"],
      },
    },
  ],
};

function encodePCM16(float32: Float32Array<ArrayBufferLike>): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0, offset = 0; i < float32.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = "";
  new Uint8Array(buffer).forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function decodePCM16(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(bytes.length / 2);
  for (let i = 0; i < float32.length; i++) {
    float32[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return float32;
}

export type GeminiLiveStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "error"
  | "closed";

export function useGeminiLive(
  sessionId: string,
  onTurnComplete: (role: "user" | "assistant", content: string) => void,
) {
  const [status, setStatus] = useState<GeminiLiveStatus>("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [clarifyingQuestions, setClarifyingQuestions] = useState<
    ClarifyingQuestion[]
  >([]);

  const sessionRef = useRef<Session | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef(0);
  const inputBufferRef = useRef("");
  const outputBufferRef = useRef("");
  const speakingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playChunk = useCallback((base64: string, ctx: AudioContext) => {
    const float32 = decodePCM16(base64);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(nextPlayTimeRef.current, ctx.currentTime);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;

    setIsSpeaking(true);
    if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
    speakingTimeoutRef.current = setTimeout(
      () => setIsSpeaking(false),
      (nextPlayTimeRef.current - ctx.currentTime) * 1000 + 150,
    );
  }, []);

  const startSession = useCallback(async () => {
    if (!sessionId) return;
    setStatus("connecting");

    const { token } = await getVoiceToken(sessionId);
    const ai = new GoogleGenAI({ apiKey: token });

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const outputCtx = new AudioContext({ sampleRate: 24000 });
    inputCtxRef.current = inputCtx;
    outputCtxRef.current = outputCtx;
    nextPlayTimeRef.current = outputCtx.currentTime;

    const session = await ai.live.connect({
      model: GEMINI_LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        tools: [askClarifyingQuestionTool],
        // systemInstruction is NOT set here — it's locked into the ephemeral
        // token server-side (voice.controller.ts), built from the session's
        // topic. Client-supplied config can be ignored by ephemeral tokens,
        // so this has to be set at token-creation time, not here.
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        toolConfig: {
          functionCallingConfig: {
            // ANY is unsupported by the Live API — AUTO + a directive system
            // instruction ("you MUST call...") is the only reliable path.
            mode: "AUTO",
            allowedFunctionNames: ["ask_clarifying_question"],
          },
        },
      },
      callbacks: {
        onopen: () => setStatus("connected"),
        onmessage: (message: LiveServerMessage) => {
          const rawFunctionCalls: FunctionCall[] | undefined =
            message.toolCall?.functionCalls;

          if (Array.isArray(rawFunctionCalls) && rawFunctionCalls.length > 0) {
            const validated: ClarifyingQuestion[] = [];
            for (const call of rawFunctionCalls) {
              if (!isClarifyingQuestionArgs(call.args)) {
                console.warn("Malformed tool-call args, skipping:", call.args);
                continue;
              }
              validated.push(call.args);
              session.sendToolResponse({
                functionResponses: [
                  {
                    id: call.id ?? crypto.randomUUID(),
                    name: call.name ?? "ask_clarifying_question",
                    response: { result: "acknowledged" },
                  },
                ],
              });
            }
            if (validated.length > 0) {
              setClarifyingQuestions((prev) => [...prev, ...validated]);
            }
            return;
          }

          const audioPart = message.serverContent?.modelTurn?.parts?.find((p) =>
            p.inlineData?.mimeType?.startsWith("audio/"),
          );
          if (audioPart?.inlineData?.data) {
            playChunk(audioPart.inlineData.data, outputCtx);
          }

          const inputDelta = message.serverContent?.inputTranscription?.text;
          if (inputDelta) inputBufferRef.current += inputDelta;

          const outputDelta = message.serverContent?.outputTranscription?.text;
          if (outputDelta) outputBufferRef.current += outputDelta;

          if (message.serverContent?.turnComplete) {
            const userText = inputBufferRef.current.trim();
            const assistantText = outputBufferRef.current.trim();

            if (userText) onTurnComplete("user", userText);
            if (assistantText) onTurnComplete("assistant", assistantText);

            inputBufferRef.current = "";
            outputBufferRef.current = "";
          }
        },
        onerror: (e: unknown) => {
          console.error("Live session error:", e);
          setStatus("error");
        },
        onclose: () => setStatus("closed"),
      },
    });

    sessionRef.current = session;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (event: AudioProcessingEvent) => {
      const input = event.inputBuffer.getChannelData(0);
      session.sendRealtimeInput({
        audio: { data: encodePCM16(input), mimeType: "audio/pcm;rate=16000" },
      });
    };

    source.connect(processor);
    processor.connect(inputCtx.destination);
  }, [sessionId, onTurnComplete, playChunk]);

  const stopSession = useCallback(() => {
    sessionRef.current?.close();
    outputCtxRef.current?.close();
    inputCtxRef.current?.close();
    if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
    setStatus("idle");
    setIsSpeaking(false);
  }, []);

  return { status, isSpeaking, clarifyingQuestions, startSession, stopSession };
}
