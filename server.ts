import 'dotenv/config';
import express from 'express';
import path from 'path';
import { spawn, spawnSync, type ChildProcess } from 'child_process';
import http from 'http';
import {
  getGnaniStatusSnapshot,
  GnaniApiError,
  GnaniKeyNotSetError,
  isGnaniKeyConfigured,
  synthesizeGnaniSpeech,
  transcribeGnaniSpeech,
  type SpeechTone,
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

  // Natural human-like Indian voice synthesis via Gnani AI Vachana (Timbre v3.0 / v2.5)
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
    } catch (err) {
      if (err instanceof GnaniKeyNotSetError) {
        lastVoiceError = { code: 'KEY_NOT_SET', detail: 'key not set' };
        res.status(503).json({
          code: 'KEY_NOT_SET',
          detail: 'key not set',
          provider: 'gnani-vachana',
          fallback: false,
        });
        return;
      }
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
          detail: 'key not set',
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

  // Expose Gnani AI Vachana voice capabilities metadata
  app.get('/api/live/status', (_req, res) => {
    const gnani = getGnaniStatusSnapshot();
    res.json({
      available: gnani.available,
      active_provider: gnani.available ? 'gnani-vachana' : 'none',
      model: `${gnani.stt_model} + ${gnani.tts_model}`,
      stt_path: '/api/stt',
      tts_path: '/api/tts',
      status: gnani.available ? 'configured' : 'key not set',
      default_voice: gnani.default_voice,
      voices: gnani.voices,
      gnani,
      last_error: lastVoiceError,
    });
  });

  // Expose TTS voice capabilities metadata for the Settings dialog
  app.get('/api/tts/status', (_req, res) => {
    const gnani = getGnaniStatusSnapshot();
    const configured = isGnaniKeyConfigured();
    res.json({
      available: configured,
      active_provider: configured ? 'gnani-vachana' : 'none',
      model: gnani.tts_model,
      stt_model: gnani.stt_model,
      status: configured ? 'configured' : 'key not set',
      gnani,
      last_error: lastVoiceError,
      default_voice: gnani.default_voice,
      voices: gnani.voices,
    });
  });

  // Proxy all other /api/* routes directly to the Python backend
  app.use('/api', proxyToPython);

  // Serve plain HTML/CSS/JS frontend from app/static
  app.use('/static', express.static(STATIC_DIR));
  app.get('/', (_req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sahayika server running on http://0.0.0.0:${PORT} (Gnani AI Vachana voice engine)`);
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
