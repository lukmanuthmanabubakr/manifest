import { env } from "../config/env.js";
import { InvalidAnswerError } from "./errors.js";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 60_000;
const MAX_ATTEMPTS = 3;
// Overload and rate limit errors are temporary, so they are worth retrying.
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

export type GeminiFile = { mimeType: string; data: Buffer | Uint8Array };

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  usageMetadata?: Record<string, number>;
  error?: { message?: string };
}

const isTextLike = (mimeType: string) =>
  mimeType.startsWith("text/") || mimeType === "message/rfc822";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Sends one prompt plus one document, returns the parsed JSON. Callers must validate it.
export async function callGemini(prompt: string, file: GeminiFile) {
  const filePart = isTextLike(file.mimeType)
    ? { text: `DOCUMENT CONTENT:\n${Buffer.from(file.data).toString("utf8")}` }
    : {
        inlineData: {
          mimeType: file.mimeType,
          data: Buffer.from(file.data).toString("base64"),
        },
      };

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }, filePart] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });

  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${ENDPOINT}/${env.GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: requestBody,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.json().catch(() => null)) as GeminiResponse | null;

    if (!res.ok) {
      if (RETRYABLE.has(res.status) && attempt < MAX_ATTEMPTS) {
        await sleep(2000 * attempt);
        continue;
      }
      throw new Error(
        `Gemini API error ${res.status}: ${body?.error?.message ?? "no details"}`,
      );
    }

    const text = body?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned no content");

    try {
      return {
        data: JSON.parse(text) as unknown,
        usage: body?.usageMetadata ?? null,
      };
    } catch {
      throw new InvalidAnswerError("Gemini returned invalid JSON");
    }
  }
}
