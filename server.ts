import 'dotenv/config';
import express from 'express';
import path from 'path';
import { spawn, spawnSync, type ChildProcess } from 'child_process';
import http from 'http';
import {
  ALLOWED_VOICES,
  GEMINI_TTS_MODEL,
  isGeminiKeyConfigured,
  synthesizeHumanSpeech,
  TtsKeyNotSetError,
  type SpeechTone,
} from './server/geminiTts';
import { attachGeminiLiveServer, getLiveStatusSnapshot } from './server/geminiLive';
import {
  getGnaniStatusSnapshot,
  GnaniApiError,
  GnaniKeyNotSetError,
  isGnaniKeyConfigured,
  synthesizeGnaniSpeech,
  transcribeGnaniSpeech,
} from './server/gnaniVoice';

const PORT = Number(process.env.PORT || 3000);
const BRIDGE_PORT = Number(process.env.PYTHON_BRIDGE_PORT || 8001);
const ROOT_DIR = process.cwd();
const STATIC_DIR = path.join(ROOT_DIR, 'app', 'static');

let pyProc: ChildProcess | null = null;

function resolvePythonExecutable(): string {
  const explicit = (process.env.PYTHON_BIN || '').trim();
  if (explicit) return explicit;

  const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
  for (const bin of candidates) {
    const check = spawnSync(bin, ['--version'], { stdio: 'ignore' });
    if (check.status === 0 && !check.error) {
      return bin;
    }
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

function startPythonBridge(): Promise<void> {
  return new Promise((resolve, reject) => {
    const pythonBin = resolvePythonExecutable();
    const child = spawn(pythonBin, ['-m', 'app.bridge'], {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        PYTHON_BRIDGE_PORT: String(BRIDGE_PORT),
        DATA_DIR: process.env.DATA_DIR || path.join(ROOT_DIR, 'data'),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    pyProc = child;

    let settled = false;
    child.stdout?.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      if (!settled && text.includes('listening on')) {
        settled = true;
        resolve();
      }
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      process.stderr.write(`[sahayika-py] ${chunk.toString()}`);
    });
    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        reject(new Error(`Python bridge exited early with code ${code}`));
      }
    });

    setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve();
      }
    }, 1500);
  });
}

function proxyToPython(req: express.Request, res: express.Response): void {
  const options: http.RequestOptions = {
    hostname: '127.0.0.1',
    port: BRIDGE_PORT,
    path: req.originalUrl,
    method: req.method,
    headers: {
      ...req.headers,
      host: `127.0.0.1:${BRIDGE_PORT}`,
    },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.status(502).json({ detail: `Python service unavailable: ${err.message}` });
    }
  });

  req.pipe(proxyReq, { end: true });
}

async function main() {
  await startPythonBridge();

  const app = express();

  let lastVoiceError: { code: string; detail: string } | null = null;

  // Natural human-like voice synthesis: prefers Gnani AI Vachana (Timbre v3.0/v2.5) when GNANI_API_KEY is set, else Gemini 3.8 TTS
  app.post('/api/tts', express.json({ limit: '64kb' }), async (req, res) => {
    const body = (req.body || {}) as {
      text?: string;
      language?: string;
      tone?: SpeechTone;
      voiceName?: string;
    };

    const text = String(body.text || '').trim();
    if (!text) {
      res.status(400).json({ detail: 'Text is required for speech synthesis.' });
      return;
    }

    if (isGnaniKeyConfigured()) {
      try {
        const result = await synthesizeGnaniSpeech({
          text: text.slice(0, 1200),
          language: body.language || 'en-IN',
          tone: body.tone || 'readback',
          voiceName: body.voiceName || 'Shivani',
        });

        lastVoiceError = null;
        res.status(200);
        res.setHeader('Content-Type', result.mimeType);
        res.setHeader('Content-Length', String(result.audioBuffer.length));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-TTS-Provider', result.provider);
        res.setHeader('X-TTS-Engine', result.model);
        res.setHeader('X-TTS-Voice', result.voiceName);
        res.setHeader('X-TTS-Cached', String(result.cached));
        res.send(result.audioBuffer);
        return;
      } catch (err) {
        if (err instanceof GnaniApiError) {
          lastVoiceError = { code: err.code, detail: err.message };
          console.warn(`[sahayika-tts] Gnani Vachana TTS (${err.code}):`, err.message);
          res.status(err.statusCode).json({
            code: err.code,
            detail: err.message,
            provider: 'gnani-vachana',
            fallback: false,
          });
          return;
        }
        const msg = err instanceof Error ? err.message : 'Gnani TTS synthesis failed';
        lastVoiceError = { code: 'GNANI_UPSTREAM_ERROR', detail: msg };
        console.warn('[sahayika-tts] Gnani Vachana TTS error:', msg);
        res.status(502).json({
          code: 'GNANI_UPSTREAM_ERROR',
          detail: msg,
          provider: 'gnani-vachana',
          fallback: false,
        });
        return;
      }
    }

    try {
      const result = await synthesizeHumanSpeech({
        text: text.slice(0, 1200),
        language: body.language || 'en-IN',
        tone: body.tone || 'readback',
        voiceName: body.voiceName || 'Kore',
      });

      lastVoiceError = null;
      res.status(200);
      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Content-Length', String(result.audioBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-TTS-Provider', 'gemini-tts');
      res.setHeader('X-TTS-Engine', result.model);
      res.setHeader('X-TTS-Voice', result.voiceName);
      res.setHeader('X-TTS-Cached', String(result.cached));
      res.send(result.audioBuffer);
    } catch (err) {
      if (err instanceof TtsKeyNotSetError) {
        lastVoiceError = { code: 'KEY_NOT_SET', detail: 'key not set' };
        res.status(503).json({
          code: 'KEY_NOT_SET',
          detail: 'key not set',
          fallback: false,
        });
        return;
      }
      const message = err instanceof Error ? err.message : 'Speech synthesis failed';

      if (/PERMISSION_DENIED|403|billing|free tier is not available/i.test(message)) {
        const detail =
          'Gemini API key requires billing/permission for this project. Add GNANI_API_KEY (or a billing-enabled GEMINI_API_KEY) in Settings > Secrets.';
        lastVoiceError = { code: 'PERMISSION_DENIED', detail };
        console.warn('[sahayika-tts] Gemini TTS requires billing-enabled API key (403 PERMISSION_DENIED).');
        res.status(403).json({
          code: 'PERMISSION_DENIED',
          detail,
          fallback: false,
        });
        return;
      }

      if (/API_KEY_INVALID|invalid api key|400/i.test(message)) {
        const detail = 'Invalid Gemini API key. Check GEMINI_API_KEY or GNANI_API_KEY in Settings > Secrets.';
        lastVoiceError = { code: 'API_KEY_INVALID', detail };
        console.warn('[sahayika-tts] Invalid Gemini API key (400 API_KEY_INVALID).');
        res.status(400).json({
          code: 'API_KEY_INVALID',
          detail,
          fallback: false,
        });
        return;
      }

      lastVoiceError = { code: 'TTS_UPSTREAM_ERROR', detail: message };
      console.warn('[sahayika-tts] Gemini TTS upstream error:', message);
      res.status(502).json({
        code: 'TTS_UPSTREAM_ERROR',
        detail: message,
        fallback: false,
      });
    }
  });

  // Multilingual Indian Speech-to-Text via Gnani AI Vachana Prisma v3.0
  app.post('/api/stt', express.json({ limit: '10mb' }), async (req, res) => {
    const body = (req.body || {}) as {
      audioBase64?: string;
      language?: string;
    };

    const audioBase64 = String(body.audioBase64 || '').trim();
    if (!audioBase64) {
      res.status(400).json({ code: 'INVALID_AUDIO', detail: 'Recorded audio data is required.' });
      return;
    }

    const audioBuffer = Buffer.from(audioBase64, 'base64');
    if (audioBuffer.length < 44 || audioBuffer.length > 8 * 1024 * 1024) {
      res.status(400).json({
        code: 'INVALID_AUDIO',
        detail: 'Audio clip must be a valid WAV recording under 8 MB.',
      });
      return;
    }

    try {
      const result = await transcribeGnaniSpeech({
        audioBuffer,
        language: body.language || 'en-IN',
      });
      lastVoiceError = null;
      res.json({
        transcript: result.transcript,
        detected_language_code: result.detectedLanguageCode,
        model: result.model,
        provider: result.provider,
        processing_time_sec: result.processingTimeSec,
      });
    } catch (err) {
      if (err instanceof GnaniKeyNotSetError) {
        lastVoiceError = { code: 'KEY_NOT_SET', detail: 'key not set' };
        res.status(503).json({
          code: 'KEY_NOT_SET',
          detail: 'GNANI_API_KEY not set. Add GNANI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (err instanceof GnaniApiError) {
        lastVoiceError = { code: err.code, detail: err.message };
        console.warn(`[sahayika-stt] Gnani Vachana STT (${err.code}):`, err.message);
        res.status(err.statusCode).json({
          code: err.code,
          detail: err.message,
        });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Speech-to-text request failed.';
      lastVoiceError = { code: 'GNANI_STT_ERROR', detail: msg };
      console.warn('[sahayika-stt] Gnani Vachana STT error:', msg);
      res.status(502).json({ code: 'GNANI_STT_ERROR', detail: msg });
    }
  });

  // Expose live voice & STT/TTS capabilities metadata
  app.get('/api/live/status', (_req, res) => {
    const gnani = getGnaniStatusSnapshot();
    const gemini = getLiveStatusSnapshot();
    const activeProvider = gnani.available
      ? 'gnani-vachana'
      : gemini.available
        ? 'gemini-live'
        : 'none';

    res.json({
      available: gnani.available || gemini.available,
      active_provider: activeProvider,
      model: gnani.available ? `${gnani.stt_model} + ${gnani.tts_model}` : gemini.model,
      ws_path: gemini.ws_path,
      stt_path: '/api/stt',
      tts_path: '/api/tts',
      status: gnani.available || gemini.available ? 'configured' : 'key not set',
      default_voice: gnani.available ? gnani.default_voice : gemini.default_voice,
      voices: gnani.available ? gnani.voices : gemini.voices,
      gnani,
      gemini,
      last_error: lastVoiceError,
    });
  });

  // Expose voice capabilities metadata for the Settings dialog
  app.get('/api/tts/status', (_req, res) => {
    const gnani = getGnaniStatusSnapshot();
    const geminiConfigured = isGeminiKeyConfigured();
    res.json({
      available: gnani.available || geminiConfigured,
      active_provider: gnani.available ? 'gnani-vachana' : geminiConfigured ? 'gemini-tts' : 'none',
      model: gnani.available ? gnani.tts_model : GEMINI_TTS_MODEL,
      live_model: getLiveStatusSnapshot().model,
      live_ws_path: getLiveStatusSnapshot().ws_path,
      status: gnani.available || geminiConfigured ? 'configured' : 'key not set',
      gnani,
      last_error: lastVoiceError,
      default_voice: gnani.available ? gnani.default_voice : 'Kore',
      voices: gnani.available ? gnani.voices : ALLOWED_VOICES,
    });
  });

  // Proxy all other /api/* routes directly to the Python backend
  app.use('/api', proxyToPython);

  // Serve plain HTML/CSS/JS frontend from app/static
  app.use('/static', express.static(STATIC_DIR));
  app.get('/', (_req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'index.html'));
  });

  const httpServer = http.createServer(app);
  attachGeminiLiveServer(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sahayika preview server running on http://0.0.0.0:${PORT} (Gemini Live WS on /api/live)`);
  });
}

function cleanup() {
  if (pyProc && !pyProc.killed) {
    pyProc.kill('SIGTERM');
  }
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

main().catch((err) => {
  console.error('Failed to start Sahayika server:', err);
  cleanup();
  process.exit(1);
});
