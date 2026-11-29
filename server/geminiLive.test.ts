import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveSystemInstruction,
  classifyLiveApiError,
  GEMINI_LIVE_MODEL,
  GEMINI_LIVE_WS_PATH,
  getLiveStatusSnapshot,
  parseLiveSessionParams,
} from './geminiLive';

test('parseLiveSessionParams validates lang, voice, and beneficiary query params', () => {
  const kn = parseLiveSessionParams('/api/live?lang=kn-IN&voice=Zephyr&beneficiary=Sunita%20Devi');
  assert.equal(kn.language, 'kn-IN');
  assert.equal(kn.voiceName, 'Zephyr');
  assert.equal(kn.beneficiary, 'Sunita Devi');

  const fallback = parseLiveSessionParams('/api/live?lang=fr-FR&voice=UnknownVoice');
  assert.equal(fallback.language, 'en-IN');
  assert.equal(fallback.voiceName, 'Kore');
  assert.equal(fallback.beneficiary, '');
});

test('buildLiveSystemInstruction adapts language guidance and preserves clinical safety boundary', () => {
  const knPrompt = buildLiveSystemInstruction({ language: 'kn-IN', beneficiary: 'Lakshmi Bai (ANC)' });
  assert.match(knPrompt, /Kannada/i);
  assert.match(knPrompt, /Lakshmi Bai/);
  assert.match(knPrompt, /Never diagnose/i);

  const hiPrompt = buildLiveSystemInstruction({ language: 'hi-IN' });
  assert.match(hiPrompt, /Hindi/i);
  assert.match(hiPrompt, /BP >= 140/);
});

test('classifyLiveApiError distinguishes key unset, billing 403, invalid key 400, and generic errors', () => {
  assert.equal(classifyLiveApiError(new Error('key not set')).code, 'KEY_NOT_SET');

  const billing = classifyLiveApiError(
    new Error('{"error":{"code":403,"message":"The Gemini API free tier is not available for this project.","status":"PERMISSION_DENIED"}}')
  );
  assert.equal(billing.code, 'PERMISSION_DENIED');
  assert.match(billing.detail, /billing/i);

  const invalid = classifyLiveApiError(new Error('API_KEY_INVALID: bad key'));
  assert.equal(invalid.code, 'API_KEY_INVALID');

  const generic = classifyLiveApiError(new Error('Socket timeout'));
  assert.equal(generic.code, 'LIVE_ERROR');
  assert.equal(generic.detail, 'Socket timeout');
});

test('getLiveStatusSnapshot reflects GEMINI_API_KEY configuration without exposing secrets', () => {
  const unset = getLiveStatusSnapshot({ GEMINI_API_KEY: '' });
  assert.equal(unset.available, false);
  assert.equal(unset.status, 'key not set');
  assert.equal(unset.model, GEMINI_LIVE_MODEL);
  assert.equal(unset.ws_path, GEMINI_LIVE_WS_PATH);

  const set = getLiveStatusSnapshot({ GEMINI_API_KEY: 'live-test-key' });
  assert.equal(set.available, true);
  assert.equal(set.status, 'configured');
});
