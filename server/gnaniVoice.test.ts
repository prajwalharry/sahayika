import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGnaniTtsPayload,
  classifyGnaniError,
  getGnaniApiKey,
  getGnaniStatusSnapshot,
  GnaniKeyNotSetError,
  isGnaniKeyConfigured,
  normalizeWavHeaderSizes,
  sanitizeGnaniLanguage,
  sanitizeGnaniVoice,
  synthesizeGnaniSpeech,
  transcribeGnaniSpeech,
} from './gnaniVoice';

test('getGnaniApiKey resolves GNANI_API_KEY, VACHANA_API_KEY, or vach_-prefixed SPEECH_API_KEY', () => {
  assert.equal(getGnaniApiKey({ GNANI_API_KEY: 'vach_demo_123' }), 'vach_demo_123');
  assert.equal(getGnaniApiKey({ VACHANA_API_KEY: 'vach_alt_456' }), 'vach_alt_456');
  assert.equal(getGnaniApiKey({ SPEECH_API_KEY: 'vach_speech_789' }), 'vach_speech_789');
  assert.equal(getGnaniApiKey({ SPEECH_API_KEY: 'other_key' }), '');
  assert.equal(isGnaniKeyConfigured({ GNANI_API_KEY: '' }), false);
  assert.equal(isGnaniKeyConfigured({ GNANI_API_KEY: 'MY_GNANI_API_KEY' }), false);
});

test('sanitizeGnaniVoice preserves valid Indian voices and maps legacy Gemini names cleanly', () => {
  assert.equal(sanitizeGnaniVoice('Lakshmi'), 'Lakshmi');
  assert.equal(sanitizeGnaniVoice('Shivani'), 'Shivani');
  assert.equal(sanitizeGnaniVoice('Kore'), 'Shivani');
  assert.equal(sanitizeGnaniVoice('Zephyr'), 'Sneha');
  assert.equal(sanitizeGnaniVoice('UnknownVoice'), 'Shivani');
});

test('buildGnaniTtsPayload sets Indian locale, model, timbre-v2.5 voice mapping, and 24kHz WAV audio_config', () => {
  const payload = buildGnaniTtsPayload({
    text: 'ನಮಸ್ಕಾರ, ಬಿಪಿ 150/95',
    language: 'kn-IN',
    tone: 'danger',
    voiceName: 'Lakshmi',
  });
  assert.equal(payload.language, 'kn-IN');
  assert.equal(payload.voice, 'Lakshmi');
  assert.equal(payload.model, 'timbre-v3.0');
  assert.equal(payload.speed, 0.96);
  assert.equal(payload.audio_config.container, 'wav');
  assert.equal(sanitizeGnaniLanguage('fr-FR'), 'en-IN');

  const fallbackPayload = buildGnaniTtsPayload(
    { text: 'Namaste', language: 'hi-IN', voiceName: 'Shivani' },
    'timbre-v2.5'
  );
  assert.equal(fallbackPayload.model, 'timbre-v2.5');
  assert.equal(fallbackPayload.voice, 'Nalini');
});

test('synthesizeGnaniSpeech throws GnaniKeyNotSetError when key is missing and parses WAV response when configured', async () => {
  await assert.rejects(
    () => synthesizeGnaniSpeech({ text: 'Hello' }, { GNANI_API_KEY: '' }),
    (err: unknown) => err instanceof GnaniKeyNotSetError
  );

  let capturedHeader = '';
  const fakeWav = Buffer.from('RIFF0000WAVEfmt mockwavbytes');
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const headers = init?.headers as Record<string, string>;
    capturedHeader = headers['X-API-Key-ID'] || '';
    return new Response(fakeWav, {
      status: 200,
      headers: { 'Content-Type': 'audio/wav' },
    });
  }) as typeof fetch;

  const result = await synthesizeGnaniSpeech(
    { text: 'Namaste Sunita', language: 'hi-IN', voiceName: 'Shivani', tone: 'readback' },
    { GNANI_API_KEY: 'vach_unit_test_key' },
    mockFetch
  );
  assert.equal(capturedHeader, 'vach_unit_test_key');
  assert.equal(result.provider, 'gnani-vachana');
  assert.equal(result.mimeType, 'audio/wav');
  assert.equal(result.audioBuffer.equals(fakeWav), true);
  assert.equal(result.cached, false);

  // Second call hits LRU cache
  const cached = await synthesizeGnaniSpeech(
    { text: 'Namaste Sunita', language: 'hi-IN', voiceName: 'Shivani', tone: 'readback' },
    { GNANI_API_KEY: 'vach_unit_test_key' },
    mockFetch
  );
  assert.equal(cached.cached, true);
});

test('transcribeGnaniSpeech posts multipart WAV with format=transcribe to Prisma v3.0 and returns transcript', async () => {
  const fakeWav = Buffer.alloc(128, 1);
  let sawFormData = false;
  let capturedFormat = '';
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    sawFormData = init?.body instanceof FormData;
    if (init?.body instanceof FormData) {
      capturedFormat = String(init.body.get('format') || '');
    }
    return new Response(
      JSON.stringify({
        success: true,
        transcript: 'Sunita Devi BP 150 by 95 swelling in feet',
        model: 'prisma-v3.0',
        detected_language_code: 'hi-IN',
        processing_time: 0.48,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const res = await transcribeGnaniSpeech(
    { audioBuffer: fakeWav, language: 'hi-IN' },
    { GNANI_API_KEY: 'vach_unit_test_key' },
    mockFetch
  );
  assert.equal(sawFormData, true);
  assert.equal(capturedFormat, 'transcribe');
  assert.equal(res.transcript, 'Sunita Devi BP 150 by 95 swelling in feet');
  assert.equal(res.detectedLanguageCode, 'hi-IN');
  assert.equal(res.model, 'prisma-v3.0');
});

test('classifyGnaniError and getGnaniStatusSnapshot produce safe messages without exposing keys', () => {
  const authErr = classifyGnaniError(401, JSON.stringify({ detail: 'Invalid API key' }));
  assert.equal(authErr.code, 'GNANI_UNAUTHORIZED');
  assert.equal(authErr.statusCode, 401);

  const rateErr = classifyGnaniError(
    429,
    JSON.stringify({ detail: { error_code: 'RATE_LIMITED', message: 'Too many requests' } })
  );
  assert.equal(rateErr.code, 'RATE_LIMITED');

  const snap = getGnaniStatusSnapshot({ GNANI_API_KEY: 'vach_secret_value' });
  assert.equal(snap.available, true);
  assert.equal(snap.status, 'configured');
  assert.equal(JSON.stringify(snap).includes('vach_secret_value'), false);
});

test('normalizeWavHeaderSizes fixes 0xFFFFFFFF streaming RIFF and data chunk sizes', () => {
  const wav = Buffer.alloc(60);
  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(0xffffffff, 4);
  wav.write('WAVE', 8, 'ascii');
  wav.write('fmt ', 12, 'ascii');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(24000, 24);
  wav.writeUInt32LE(48000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(0xffffffff, 40);

  const normalized = normalizeWavHeaderSizes(wav);
  assert.equal(normalized.readUInt32LE(4), 52);
  assert.equal(normalized.readUInt32LE(40), 16);
});
