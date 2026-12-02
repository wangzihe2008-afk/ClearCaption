import { captionCatalog } from '../web/shared/language-catalog.js';
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const TEXT_MODEL = 'gemini-3.5-flash-lite';
export const LIVE_MODEL = 'gemini-3.5-transcribe-live';

export class GeminiError extends Error {
  constructor(code, status = 502) { super(code); this.status = status; }
}

async function request(env, route, payload) {
  if (!env.GEMINI_API_KEY?.trim()) throw new GeminiError('AI_NOT_CONFIGURED', 503);
  let response;
  try {
    response = await fetch(`${BASE}/${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY.trim() },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(45000),
    });
  } catch { throw new GeminiError('CONNECTION_FAILED'); }
  // Do not forward provider errors: they may include request or credential details.
  if (!response.ok) throw new GeminiError(response.status === 429 ? 'PROVIDER_BUSY' : 'PROVIDER_ERROR');
  try { return await response.json(); }
  catch { throw new GeminiError('PROVIDER_ERROR'); }
}

export async function complete(env, instruction, input) {
  const model = env.GEMINI_TEXT_MODEL || TEXT_MODEL;
  const data = await request(env, `models/${encodeURIComponent(model)}:generateContent`, {
    systemInstruction: { parts: [{ text: instruction }] },
    contents: [{ role: 'user', parts: [{ text: input }] }],
  });
  const candidate = data.candidates?.[0];
  const text = candidate?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('').trim();
  if (!text || (candidate.finishReason && candidate.finishReason !== 'STOP')) throw new GeminiError('PROVIDER_ERROR');
  return text;
}

export async function realtimeToken(env, language) {
  const setup = {
    model: `models/${env.GEMINI_LIVE_MODEL || LIVE_MODEL}`,
    generationConfig: { responseModalities: ['TEXT'] },
    inputAudioTranscription: { languageCodes: language === 'auto' ? [] : [captionCatalog[language]?.bcp47 || language], mode: 'VERBATIM' },
    realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 700, prefixPaddingMs: 300 } },
  };
  const now = Date.now();
  const expires = now + 30 * 60000;
  const token = await request(env, 'auth_tokens', {
    uses: 1, expireTime: new Date(expires).toISOString(),
    newSessionExpireTime: new Date(now + 60000).toISOString(),
    bidiGenerateContentSetup: setup,
  });
  if (typeof token.name !== 'string' || !token.name.startsWith('auth_tokens/')) throw new GeminiError('PROVIDER_ERROR');
  return { provider: 'gemini', value: token.name, expires_at: Math.floor(expires / 1000), setup };
}
