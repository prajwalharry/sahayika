import { GoogleGenAI } from '@google/genai';

export const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const ALLOWED_VOICES = ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'] as const;
export type GeminiVoiceName = (typeof ALLOWED_VOICES)[number];

export type SpeechTone = 'schedule' | 'readback' | 'plausibility' | 'danger' | 'saved';

export interface TtsRequest {
  text: string;
  language?: string;
  tone?: SpeechTone;
  voiceName?: string;
}

export interface TtsResult {
  audioBuffer: Buffer;
  mimeType: string;
  voiceName: GeminiVoiceName;
  model: string;
  cached: boolean;
}

export class TtsKeyNotSetError extends Error {
  readonly code = 'KEY_NOT_SET';
  constructor() {
    super('key not set');
    this.name = 'TtsKeyNotSetError';
  }
}

const MAX_CACHE_ENTRIES = 40;
const audioCache = new Map<string, Buffer>();

export function sanitizeVoiceName(voiceName?: string): GeminiVoiceName {
  if (voiceName && (ALLOWED_VOICES as readonly string[]).includes(voiceName)) {
    return voiceName as GeminiVoiceName;
  }
  return 'Kore';
}

export function buildSpeechStyle(tone: SpeechTone = 'readback', language = 'en-IN'): string {
  const langLower = language.toLowerCase();
  const localeHint = langLower.startsWith('kn')
    ? 'speaking natural, everyday spoken Kannada with warm Indian cadence'
    : langLower.startsWith('hi')
      ? 'speaking natural, conversational Hindi with warm Indian cadence'
      : 'speaking natural, clear Indian English with warm everyday cadence';

  switch (tone) {
    case 'danger':
      return `Caring, urgent, steady Indian female community health supervisor ${localeHint}. Sound genuinely attentive and protective, emphasizing the danger sign clearly without sounding robotic.`;
    case 'plausibility':
      return `Gentle, polite, attentive Indian community health companion ${localeHint}. Kindly ask to double-check the unusual number at a calm, helpful pace.`;
    case 'schedule':
      return `Warm, friendly, encouraging Indian female health assistant ${localeHint}. Read the morning home-visit schedule smoothly like a helpful colleague starting the day.`;
    case 'saved':
      return `Warm, reassuring, softly cheerful Indian female health assistant ${localeHint}, confirming the visit record is safely saved.`;
    case 'readback':
    default:
      return `Calm, warm, human Indian female healthcare helper ${localeHint}. Read each health measurement clearly with natural conversational pauses and genuine warmth.`;
  }
}

export function buildCacheKey(
  text: string,
  language: string,
  tone: SpeechTone,
  voiceName: GeminiVoiceName
): string {
  return `${voiceName}|${language}|${tone}|${text.trim()}`;
}

export function isGeminiKeyConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  const key = (env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getCache(key: string): Buffer | undefined {
  const hit = audioCache.get(key);
  if (hit) {
    // Refresh LRU ordering
    audioCache.delete(key);
    audioCache.set(key, hit);
  }
  return hit;
}

function setCache(key: string, buf: Buffer): void {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, buf);
}

export async function synthesizeHumanSpeech(
  req: TtsRequest,
  env: NodeJS.ProcessEnv = process.env
): Promise<TtsResult> {
  const cleanText = (req.text || '').trim();
  if (!cleanText) {
    throw new Error('Text is required for speech synthesis.');
  }

  if (!isGeminiKeyConfigured(env)) {
    throw new TtsKeyNotSetError();
  }

  const language = req.language || 'en-IN';
  const tone: SpeechTone = req.tone || 'readback';
  const voiceName = sanitizeVoiceName(req.voiceName);
  const cacheKey = buildCacheKey(cleanText, language, tone, voiceName);

  const cachedBuf = getCache(cacheKey);
  if (cachedBuf) {
    return {
      audioBuffer: cachedBuf,
      mimeType: 'audio/wav',
      voiceName,
      model: GEMINI_TTS_MODEL,
      cached: true,
    };
  }

  const ai = new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY!.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const style = buildSpeechStyle(tone, language);
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;
      if (!base64Audio) {
        throw new Error('Gemini TTS returned no audio payload.');
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      const mimeType = inlineData?.mimeType || 'audio/wav';
      setCache(cacheKey, wavBuffer);

      return {
        audioBuffer: wavBuffer,
        mimeType,
        voiceName,
        model: GEMINI_TTS_MODEL,
        cached: false,
      };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /\b(429|500|502|503|504|UNAVAILABLE|RESOURCE_EXHAUSTED)\b/i.test(msg);
      if (!isRetryable || attempt === 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini TTS synthesis failed.');
}
