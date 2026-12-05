import 'server-only';
import { z } from 'zod';

export async function generateJson<T>(instruction: string, schema: z.ZodType<T>): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('unconfigured');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: instruction }] }], generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: z.toJSONSchema(schema) } } } }),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error('provider');
  const envelope = z.object({ candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string() })) }) })).min(1) }).parse(await response.json());
  return schema.parse(JSON.parse(envelope.candidates[0].content.parts.map(part => part.text).join('')));
}
