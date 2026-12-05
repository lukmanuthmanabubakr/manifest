import { env } from '../config/env.js';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 60_000;

export type GeminiFile = { mimeType: string; data: Buffer | Uint8Array };

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  usageMetadata?: Record<string, number>;
  error?: { message?: string };
}

const isTextLike = (mimeType: string) =>
  mimeType.startsWith('text/') || mimeType === 'message/rfc822';

// Sends one prompt plus one document, returns the parsed JSON. Callers must validate it.
export async function callGemini(prompt: string, file: GeminiFile) {
  const filePart = isTextLike(file.mimeType)
    ? { text: `DOCUMENT CONTENT:\n${Buffer.from(file.data).toString('utf8')}` }
    : {
        inlineData: {
          mimeType: file.mimeType,
          data: Buffer.from(file.data).toString('base64'),
        },
      };

  const res = await fetch(`${ENDPOINT}/${env.GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, filePart] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const body = (await res.json().catch(() => null)) as GeminiResponse | null;
  if (!res.ok) {
    throw new Error(`Gemini API error ${res.status}: ${body?.error?.message ?? 'no details'}`);
  }

  const text = body?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned no content');

  try {
    return { data: JSON.parse(text) as unknown, usage: body?.usageMetadata ?? null };
  } catch {
    throw new Error('Gemini returned invalid JSON');
  }
}