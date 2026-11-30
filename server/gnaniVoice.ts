export type SpeechTone = 'schedule' | 'readback' | 'plausibility' | 'danger' | 'saved';

export const GNANI_BASE_URL = 'https://api.vachana.ai';
export const GNANI_TTS_ENDPOINT = `${GNANI_BASE_URL}/api/v1/tts/inference`;
export const GNANI_STT_ENDPOINT = `${GNANI_BASE_URL}/stt/v3`;

export const GNANI_TTS_MODEL_PRIMARY = 'timbre-v3.0';
export const GNANI_TTS_MODEL_FALLBACK = 'timbre-v2.5';
export const GNANI_STT_MODEL = 'prisma-v3.0';

export const GNANI_VOICES = [
  'Shivani',
  'Lakshmi',
  'Kalpana',
  'Shruthi',
  'Sneha',
  'Manjunath',
] as const;

export type GnaniVoiceName = (typeof GNANI_VOICES)[number];
export type GnaniLanguageCode = 'kn-IN' | 'hi-IN' | 'en-IN';

const LEGACY_VOICE_MAP: Record<string, GnaniVoiceName> = {
  Kore: 'Shivani',
  Zephyr: 'Sneha',
  Puck: 'Kalpana',
  Charon: 'Shruthi',
  Fenrir: 'Manjunath',
};

const TIMBRE_V25_FALLBACK_VOICE_MAP: Record<GnaniVoiceName, string> = {
  Shivani: 'Nalini',
  Lakshmi: 'Kaveri',
  Kalpana: 'Asmita',
  Shruthi: 'Suhana',
  Sneha: 'Poorvi',
  Manjunath: 'Deepak',
};

const VALID_LANGUAGES: readonly GnaniLanguageCode[] = ['kn-IN', 'hi-IN', 'en-IN'];

export class GnaniKeyNotSetError extends Error {
  readonly code = 'KEY_NOT_SET';
  constructor() {
    super('key not set');
    this.name = 'GnaniKeyNotSetError';
  }
}

export class GnaniApiError extends Error {
  readonly code: string;
  readonly statusCode: number;
  constructor(code: string, message: string, statusCode = 502) {
    super(message);
    this.name = 'GnaniApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface GnaniTtsRequest {
  text: string;
  language?: string;
  tone?: SpeechTone;
  voiceName?: string;
}

export interface GnaniTtsResult {
  audioBuffer: Buffer;
  mimeType: string;
  voiceName: GnaniVoiceName;
  model: string;
  provider: 'gnani-vachana';
  cached: boolean;
}

export interface GnaniSttRequest {
  audioBuffer: Buffer;
  language?: string;
  filename?: string;
}

export interface GnaniSttResult {
  transcript: string;
  detectedLanguageCode: string;
  model: string;
  provider: 'gnani-vachana';
  processingTimeSec?: number;
}

const MAX_CACHE_ENTRIES = 40;
const ttsCache = new Map<string, { buffer: Buffer; mimeType: string; model: string }>();

export function getGnaniApiKey(env: NodeJS.ProcessEnv = process.env): string {
  const candidates = [
    env.GNANI_API_KEY,
    env.VACHANA_API_KEY,
    // Also support users placing a vach_ key in SPEECH_API_KEY
    env.SPEECH_API_KEY && env.SPEECH_API_KEY.trim().startsWith('vach_') ? env.SPEECH_API_KEY : '',
  ];
  for (const raw of candidates) {
    const trimmed = (raw || '').trim();
    if (trimmed && trimmed !== 'MY_GNANI_API_KEY') {
      return trimmed;
    }
  }
  return '';
}

export function isGnaniKeyConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(getGnaniApiKey(env));
}

export function sanitizeGnaniLanguage(lang?: string | null): GnaniLanguageCode {
  if (lang && (VALID_LANGUAGES as readonly string[]).includes(lang)) {
    return lang as GnaniLanguageCode;
  }
  return 'en-IN';
}

export function sanitizeGnaniVoice(voiceName?: string | null): GnaniVoiceName {
  const trimmed = (voiceName || '').trim();
  if (trimmed && (GNANI_VOICES as readonly string[]).includes(trimmed)) {
    return trimmed as GnaniVoiceName;
  }
  if (trimmed && LEGACY_VOICE_MAP[trimmed]) {
    return LEGACY_VOICE_MAP[trimmed];
  }
  return 'Shivani';
}

export function getSpeedForTone(tone: SpeechTone = 'readback'): number {
  switch (tone) {
    case 'plausibility':
      return 0.94;
    case 'danger':
      return 0.96;
    case 'schedule':
    case 'saved':
    case 'readback':
    default:
      return 1.0;
  }
}

export function buildGnaniTtsPayload(
  req: GnaniTtsRequest,
  model: string = GNANI_TTS_MODEL_PRIMARY
) {
  const language = sanitizeGnaniLanguage(req.language);
  const v3Voice = sanitizeGnaniVoice(req.voiceName);
  const voice =
    model === GNANI_TTS_MODEL_FALLBACK
      ? TIMBRE_V25_FALLBACK_VOICE_MAP[v3Voice] || 'Nalini'
      : v3Voice;
  const speed = getSpeedForTone(req.tone);

  return {
    text: (req.text || '').trim().slice(0, 1200),
    voice,
    model,
    language,
    speed,
    audio_config: {
      encoding: 'linear_pcm',
      container: 'wav',
      num_channels: 1,
      sample_rate: 24000,
      sample_width: 2,
    },
  };
}

export function classifyGnaniError(statusCode: number, bodyText: string): GnaniApiError {
  let message = bodyText.trim();
  let code = 'GNANI_UPSTREAM_ERROR';

  try {
    const parsed = JSON.parse(bodyText) as {
      detail?: string | { message?: string; error_code?: string };
      error?: { message?: string; type?: string };
      message?: string;
    };
    if (typeof parsed.detail === 'string') {
      message = parsed.detail;
    } else if (parsed.detail && typeof parsed.detail === 'object') {
      message = parsed.detail.message || message;
      code = parsed.detail.error_code || code;
    } else if (parsed.error?.message) {
      message = parsed.error.message;
      code = parsed.error.type || code;
    } else if (parsed.message) {
      message = parsed.message;
    }
  } catch {
    // keep raw message
  }

  if (statusCode === 401 || statusCode === 403) {
    return new GnaniApiError(
      'GNANI_UNAUTHORIZED',
      message || 'Invalid or unauthorized GNANI_API_KEY. Check your key in Settings > Secrets.',
      statusCode
    );
  }
  if (statusCode === 429) {
    return new GnaniApiError(
      'RATE_LIMITED',
      message || 'Gnani AI rate limit reached. Please wait a moment and try again.',
      429
    );
  }
  return new GnaniApiError(code, message || `Gnani AI request failed (${statusCode}).`, statusCode);
}

function getCache(key: string) {
  const hit = ttsCache.get(key);
  if (hit) {
    ttsCache.delete(key);
    ttsCache.set(key, hit);
  }
  return hit;
}

function setCache(key: string, entry: { buffer: Buffer; mimeType: string; model: string }) {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, entry);
}

export function normalizeWavHeaderSizes(buffer: Buffer): Buffer {
  if (
    buffer.length < 44 ||
    buffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    buffer.subarray(8, 12).toString('ascii') !== 'WAVE'
  ) {
    return buffer;
  }

  const out = Buffer.from(buffer);
  const riffSize = out.readUInt32LE(4);
  if (riffSize === 0xffffffff || riffSize === 0) {
    out.writeUInt32LE((out.length - 8) >>> 0, 4);
  }

  let offset = 12;
  while (offset + 8 <= out.length) {
    const chunkId = out.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = out.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      if (chunkSize === 0xffffffff || chunkSize === 0) {
        out.writeUInt32LE((out.length - (offset + 8)) >>> 0, offset + 4);
      }
      break;
    }
    if (chunkSize === 0xffffffff || offset + 8 + chunkSize > out.length) {
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return out;
}

async function decodeTtsAudioResponse(
  res: Response
): Promise<{ buffer: Buffer; mimeType: string }> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/json')) {
    const json = (await res.json()) as {
      audio?: string;
      audio_base64?: string;
      audio_content?: string;
      data?: string | { audio?: string };
      mime_type?: string;
    };
    const b64 =
      json.audio ||
      json.audio_base64 ||
      json.audio_content ||
      (typeof json.data === 'string' ? json.data : json.data?.audio) ||
      '';
    if (!b64) {
      throw new GnaniApiError('EMPTY_AUDIO', 'Gnani TTS JSON response contained no audio data.', 502);
    }
    return {
      buffer: normalizeWavHeaderSizes(Buffer.from(b64, 'base64')),
      mimeType: json.mime_type || 'audio/wav',
    };
  }

  const arrayBuf = await res.arrayBuffer();
  const rawBuffer = Buffer.from(arrayBuf);
  if (!rawBuffer.length) {
    throw new GnaniApiError('EMPTY_AUDIO', 'Gnani TTS returned an empty audio stream.', 502);
  }
  const buffer = normalizeWavHeaderSizes(rawBuffer);
  const mimeType = contentType.startsWith('audio/') ? contentType.split(';')[0] : 'audio/wav';
  return { buffer, mimeType };
}

export async function synthesizeGnaniSpeech(
  req: GnaniTtsRequest,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<GnaniTtsResult> {
  const cleanText = (req.text || '').trim();
  if (!cleanText) {
    throw new GnaniApiError('INVALID_INPUT', 'Text is required for speech synthesis.', 400);
  }

  const apiKey = getGnaniApiKey(env);
  if (!apiKey) {
    throw new GnaniKeyNotSetError();
  }

  const language = sanitizeGnaniLanguage(req.language);
  const voiceName = sanitizeGnaniVoice(req.voiceName);
  const tone: SpeechTone = req.tone || 'readback';
  const cacheKey = `${voiceName}|${language}|${tone}|${cleanText}`;

  const hit = getCache(cacheKey);
  if (hit) {
    return {
      audioBuffer: hit.buffer,
      mimeType: hit.mimeType,
      voiceName,
      model: hit.model,
      provider: 'gnani-vachana',
      cached: true,
    };
  }

  const modelsToTry = [GNANI_TTS_MODEL_PRIMARY, GNANI_TTS_MODEL_FALLBACK];
  let lastError: GnaniApiError | null = null;

  for (let i = 0; i < modelsToTry.length; i += 1) {
    const model = modelsToTry[i];
    const payload = buildGnaniTtsPayload(req, model);

    const res = await fetchImpl(GNANI_TTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key-ID': apiKey,
        'User-Agent': 'Sahayika/1.0',
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const { buffer, mimeType } = await decodeTtsAudioResponse(res);
      setCache(cacheKey, { buffer, mimeType, model });
      return {
        audioBuffer: buffer,
        mimeType,
        voiceName,
        model,
        provider: 'gnani-vachana',
        cached: false,
      };
    }

    const errText = await res.text().catch(() => '');
    lastError = classifyGnaniError(res.status, errText);

    // Do not retry auth or rate-limit errors with fallback model
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      throw lastError;
    }
  }

  throw lastError || new GnaniApiError('GNANI_UPSTREAM_ERROR', 'Gnani TTS synthesis failed.', 502);
}

export async function transcribeGnaniSpeech(
  req: GnaniSttRequest,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<GnaniSttResult> {
  const apiKey = getGnaniApiKey(env);
  if (!apiKey) {
    throw new GnaniKeyNotSetError();
  }
  if (!req.audioBuffer || req.audioBuffer.length < 44) {
    throw new GnaniApiError('INVALID_AUDIO', 'Recorded audio clip is empty or too short.', 400);
  }

  const language = sanitizeGnaniLanguage(req.language);
  const form = new FormData();
  const audioBytes = new Uint8Array(req.audioBuffer);
  const audioBlob = new Blob([audioBytes], { type: 'audio/wav' });
  form.append('audio_file', audioBlob, req.filename || 'visit_note.wav');
  form.append('model', GNANI_STT_MODEL);
  form.append('language_code', language);
  form.append('format', 'transcribe');

  const res = await fetchImpl(GNANI_STT_ENDPOINT, {
    method: 'POST',
    headers: {
      'X-API-Key-ID': apiKey,
      'User-Agent': 'Sahayika/1.0',
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw classifyGnaniError(res.status, errText);
  }

  const data = (await res.json()) as {
    transcript?: string;
    detected_language_code?: string;
    model?: string;
    processing_time?: number;
  };

  return {
    transcript: String(data.transcript || '').trim(),
    detectedLanguageCode: data.detected_language_code || language,
    model: data.model || GNANI_STT_MODEL,
    provider: 'gnani-vachana',
    processingTimeSec: typeof data.processing_time === 'number' ? data.processing_time : undefined,
  };
}

export function getGnaniStatusSnapshot(env: NodeJS.ProcessEnv = process.env) {
  const configured = isGnaniKeyConfigured(env);
  return {
    available: configured,
    provider: 'gnani-vachana' as const,
    tts_model: GNANI_TTS_MODEL_PRIMARY,
    stt_model: GNANI_STT_MODEL,
    status: configured ? 'configured' : 'key not set',
    default_voice: 'Shivani' as GnaniVoiceName,
    voices: GNANI_VOICES,
  };
}
