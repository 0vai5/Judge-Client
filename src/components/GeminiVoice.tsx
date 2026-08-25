import { useRef, useState, useCallback } from "react";
import {
  GoogleGenAI,
  Modality,
  LiveServerMessage,
  Session,
  type FunctionCall,
  Type, // <-- Step: enum needed for schema "type" fields (fixes error 6)
} from "@google/genai";
import cookie from "js-cookie";

const GEMINI_LIVE_MODEL = "gemini-3.1-flash-live-preview";
const BACKEND_TOKEN_URL = "http://localhost:5000/api/voice/token";

interface ClarifyingQuestionArgs {
  subject: string;
  concept: string;
  question: string;
}

function isClarifyingQuestionArgs(
  value: unknown,
): value is ClarifyingQuestionArgs {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.subject === "string" &&
    typeof v.concept === "string" &&
    typeof v.question === "string"
  );
}

interface VoiceTokenResponse {
  data: { token: string };
}

// --- Step: fixes error 6 ---
// Every "type" field now uses the Type enum instead of a raw string,
// which is what Schema actually requires.
const askClarifyingQuestionTool = {
  functionDeclarations: [
    {
      name: "ask_clarifying_question",
      description:
        "Call this when the student's explanation is vague, skips a step, or glosses over something important. Ask a subject-appropriate follow-up question.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
            description: "math | physics | chemistry | biology | general",
          },
          concept: {
            type: Type.STRING,
            description:
              "The specific concept being questioned, e.g. 'why pressure changes'",
          },
          question: {
            type: Type.STRING,
            description:
              "The actual follow-up question to ask the student out loud",
          },
        },
        required: ["subject", "concept", "question"],
      },
    },
  ],
};

const SYSTEM_INSTRUCTION = `You are a curious, slightly-challenging student listening to someone explain a topic out loud.

CRITICAL RULE: When you notice a genuine gap — a skipped step, unsupported claim, or vague "and then it just works" moment — you MUST call the ask_clarifying_question function. Do NOT ask the question out loud in speech. The function call IS how you ask the question; speaking it defeats the purpose.

Otherwise:
- Stay quiet and let the student talk through their explanation naturally.
- Don't call the function more than once every 30-45 seconds of speech.
- For physics/chemistry, bias toward asking for a numerical or an equation.
- For maths, bias toward a worked step or proof.
- For general topics, bias toward a plain "why" or "what happens if" follow-up.
- Never say "incorrect" — stay curious.`;

// --- Step: fixes error 5 ---
// Widened to Float32Array<ArrayBufferLike> since that's what
// AudioBuffer.getChannelData() actually returns in current lib.dom types.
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

// This one already returns a plain ArrayBuffer-backed Float32Array
// (via `new Float32Array(number)`), so copyToChannel accepts it as-is.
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

export default function GeminiVoiceTest() {
  // --- Step: fixes errors 1/2/3/4 ---
  // Generic stays on the same line as the call — no multi-line <...>.
  const [status, setStatus] = useState<
    "idle" | "connecting" | "connected" | "error" | "closed"
  >("idle");
  const [clarifyingQuestions, setClarifyingQuestions] = useState<
    ClarifyingQuestionArgs[]
  >([]);

  const sessionRef = useRef<Session | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef(0);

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
  }, []);

  const startSession = async () => {
    setStatus("connecting");

    const jwt = cookie.get("judge_token");
    const res = await fetch(BACKEND_TOKEN_URL, {
      headers: { Authorization: `Bearer ${jwt ?? ""}` },
      method: "POST",
      body: JSON.stringify({}),
    });

    const { data } = (await res.json()) as VoiceTokenResponse;

    const ai = new GoogleGenAI({ apiKey: data.token });

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const outputCtx = new AudioContext({ sampleRate: 24000 });
    outputCtxRef.current = outputCtx;
    nextPlayTimeRef.current = outputCtx.currentTime;

    const session = await ai.live.connect({
      model: GEMINI_LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        tools: [askClarifyingQuestionTool],
        // toolConfig removed — not respected by Live API, was doing nothing
        systemInstruction: SYSTEM_INSTRUCTION,
        // --- Step: force the model to actually consider calling the tool ---
        // AUTO lets the model ignore the tool entirely, which is what's happening now.
        // ANY forces it to pick from the declared functions when it decides to act,
        // rather than defaulting to a plain audio reply every time.
        toolConfig: {
          functionCallingConfig: {
            mode: "ANY",
            allowedFunctionNames: ["ask_clarifying_question"],
          },
        },
      },
      callbacks: {
        onopen: () => setStatus("connected"),
        onmessage: (message: LiveServerMessage) => {
          // --- Step: temporary raw log to confirm message shape while debugging ---
          console.log("RAW MESSAGE:", JSON.stringify(message, null, 2));

          const rawFunctionCalls: FunctionCall[] | undefined =
            message.toolCall?.functionCalls;

          if (Array.isArray(rawFunctionCalls) && rawFunctionCalls.length > 0) {
            const validatedQuestions: ClarifyingQuestionArgs[] = [];

            for (const call of rawFunctionCalls) {
              if (!isClarifyingQuestionArgs(call.args)) {
                console.warn("Malformed tool-call args, skipping:", call.args);
                continue;
              }

              console.log("Clarifying question fired:", call.args);
              validatedQuestions.push(call.args);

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

            if (validatedQuestions.length > 0) {
              setClarifyingQuestions((prev) => [
                ...prev,
                ...validatedQuestions,
              ]);
            }
            return;
          }

          const audioPart = message.serverContent?.modelTurn?.parts?.find((p) =>
            p.inlineData?.mimeType?.startsWith("audio/"),
          );
          if (audioPart?.inlineData?.data) {
            playChunk(audioPart.inlineData.data, outputCtx);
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
  };

  const stopSession = () => {
    sessionRef.current?.close();
    outputCtxRef.current?.close();
    setStatus("idle");
  };

  return (
    <div>
      <p>Status: {status}</p>
      <button onClick={startSession} disabled={status === "connected"}>
        Start Session
      </button>
      <button onClick={stopSession} disabled={status !== "connected"}>
        Stop
      </button>

      <ul>
        {clarifyingQuestions.map((q, i) => (
          <li key={`${q.concept}-${i}`}>
            [{q.subject}] {q.concept}: {q.question}
          </li>
        ))}
      </ul>
    </div>
  );
}
