type Schema = Record<string, unknown>;
export const string = { type: 'string' };
export const array = (items: Schema) => ({ type: 'array', items });
export const object = (properties: Record<string, Schema>) => ({
  type: 'object', properties, required: Object.keys(properties),
});

export class LearningProviderError extends Error {
  readonly status: number;

  constructor(provider: 'Gemini' | 'DeepL', detail: string, status = 503) {
    super(provider + ' ' + detail);
    this.name = 'LearningProviderError';
    this.status = status;
  }
}

async function provider(name: 'Gemini' | 'DeepL', url: string, headers: Record<string, string>, body: unknown) {
  const signal = AbortSignal.timeout(name === 'Gemini' ? 45_000 : 25_000);
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal, cache: 'no-store',
    });
    if (response.status === 429) throw new LearningProviderError(name, 'is rate limited. Try again shortly.', 429);
    if (response.status === 456) throw new LearningProviderError(name, 'has reached its translation quota.');
    if ([401, 403].includes(response.status)) throw new LearningProviderError(name, 'rejected the configured API credentials.');
    if (!response.ok) throw new LearningProviderError(name, 'returned HTTP ' + response.status + '. Try again.');
    return await response.json();
  } catch (error) {
    if (error instanceof LearningProviderError) throw error;
    if (signal.aborted) throw new LearningProviderError(name, 'took too long to respond. Try again.', 504);
    if (error instanceof SyntaxError) throw new LearningProviderError(name, 'returned an unreadable response. Try again.');
    throw new LearningProviderError(name, 'could not be reached. Try again.');
  }
}

export async function generate(instruction: string, input: unknown, schema: Schema): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new LearningProviderError('Gemini', 'is missing its server API key.');
  const result = await provider(
    'Gemini',
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent',
    { 'x-goog-api-key': key },
    {
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
      },
    },
  );
  const output = result.candidates?.[0]?.content?.parts?.filter(
    (part: { thought?: boolean }) => !part.thought,
  ).map((part: { text?: string }) => part.text ?? '').join('') ?? '';
  try {
    return JSON.parse(output);
  } catch {
    throw new LearningProviderError('Gemini', 'did not return a complete answer. Try again.', 502);
  }
}

export async function translate(passage: string): Promise<string> {
  const key = process.env.DEEPL_API_KEY;
  if (!key) throw new LearningProviderError('DeepL', 'is missing its server API key.');
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const result = await provider('DeepL', 'https://' + host + '/v2/translate', { Authorization: 'DeepL-Auth-Key ' + key }, {
    text: [passage], source_lang: 'JA', target_lang: 'EN-US',
  });
  const translation = result.translations?.[0]?.text;
  if (typeof translation !== 'string' || !translation.trim()) throw new LearningProviderError('DeepL', 'did not return a translation. Try again.', 502);
  return translation;
}
