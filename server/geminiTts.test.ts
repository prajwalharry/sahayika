import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCacheKey,
  buildSpeechStyle,
  isGeminiKeyConfigured,
  sanitizeVoiceName,
  synthesizeHumanSpeech,
  TtsKeyNotSetError,
} from './geminiTts';

test('sanitizeVoiceName allows valid Gemini voices and falls back to Kore', () => {
  assert.equal(sanitizeVoiceName('Zephyr'), 'Zephyr');
  assert.equal(sanitizeVoiceName('Puck'), 'Puck');
  assert.equal(sanitizeVoiceName('InvalidVoice'), 'Kore');
  assert.equal(sanitizeVoiceName(undefined), 'Kore');
});

test('buildSpeechStyle adapts prosody to language and clinical tone', () => {
  const knDanger = buildSpeechStyle('danger', 'kn-IN');
  assert.match(knDanger, /Kannada/i);
  assert.match(knDanger, /urgent/i);

  const hiPlausibility = buildSpeechStyle('plausibility', 'hi-IN');
  assert.match(hiPlausibility, /Hindi/i);
  assert.match(hiPlausibility, /gentle/i);

  const enReadback = buildSpeechStyle('readback', 'en-IN');
  assert.match(enReadback, /Indian English/i);
  assert.match(enReadback, /natural/i);
});

test('isGeminiKeyConfigured treats blank and placeholder keys as unset', () => {
  assert.equal(isGeminiKeyConfigured({}), false);
  assert.equal(isGeminiKeyConfigured({ GEMINI_API_KEY: '' }), false);
  assert.equal(isGeminiKeyConfigured({ GEMINI_API_KEY: 'MY_GEMINI_API_KEY' }), false);
  assert.equal(isGeminiKeyConfigured({ GEMINI_API_KEY: 'real-test-key' }), true);
});

test('synthesizeHumanSpeech throws TtsKeyNotSetError cleanly when key is absent', async () => {
  await assert.rejects(
    () => synthesizeHumanSpeech({ text: 'Hello Sunita', language: 'en-IN' }, {}),
    (err: unknown) => err instanceof TtsKeyNotSetError && err.message === 'key not set'
  );
});

test('buildCacheKey separates audio clips by voice, language, tone, and text', () => {
  const a = buildCacheKey('BP 120 by 80', 'en-IN', 'readback', 'Kore');
  const b = buildCacheKey('BP 120 by 80', 'en-IN', 'danger', 'Kore');
  const c = buildCacheKey('BP 120 by 80', 'hi-IN', 'readback', 'Kore');
  assert.notEqual(a, b);
  assert.notEqual(a, c);
});
