import type http from 'http';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ALLOWED_VOICES,
  isGeminiKeyConfigured,
  sanitizeVoiceName,
  type GeminiVoiceName,
} from './geminiTts';

export const GEMINI_LIVE_MODEL = 'gemini-3.8-live';
export const GEMINI_LIVE_WS_PATH = '/api/live';

export type SupportedLiveLang = 'kn-IN' | 'hi-IN' | 'en-IN';

export interface LiveSessionParams {
  language: SupportedLiveLang;
  voiceName: GeminiVoiceName;
  beneficiary: string;
}

export interface ClassifiedLiveError {
  code: 'KEY_NOT_SET' | 'PERMISSION_DENIED' | 'API_KEY_INVALID' | 'LIVE_ERROR';
  detail: string;
}

const VALID_LANGS: readonly SupportedLiveLang[] = ['kn-IN', 'hi-IN', 'en-IN'];

export function sanitizeLiveLanguage(lang?: string | null): SupportedLiveLang {
  if (lang && (VALID_LANGS as readonly string[]).includes(lang)) {
    return lang as SupportedLiveLang;
  }
  return 'en-IN';
}

export function parseLiveSessionParams(requestUrl = '/api/live'): LiveSessionParams {
  try {
    const parsed = new URL(requestUrl, 'http://localhost');
    const language = sanitizeLiveLanguage(parsed.searchParams.get('lang'));
    const voiceName = sanitizeVoiceName(parsed.searchParams.get('voice') || undefined);
    const beneficiary = (parsed.searchParams.get('beneficiary') || '').trim().slice(0, 140);
    return { language, voiceName, beneficiary };
  } catch {
    return { language: 'en-IN', voiceName: 'Kore', beneficiary: '' };
  }
}

export function buildLiveSystemInstruction(params: {
  language: SupportedLiveLang;
  beneficiary?: string;
}): string {
  const langInstruction =
    params.language === 'kn-IN'
      ? 'Speak and understand natural, everyday spoken Kannada (kn-IN) with a warm Karnataka cadence. Reply primarily in Kannada unless the worker switches language.'
      : params.language === 'hi-IN'
        ? 'Speak and understand natural, conversational Hindi (hi-IN) with a warm Indian cadence. Reply primarily in Hindi unless the worker switches language.'
        : 'Speak and understand clear, warm Indian English (en-IN) as well as Hindi/Kannada clinical terms. Reply in natural Indian English.';

  const contextLine = params.beneficiary
    ? `Active home-visit beneficiary context: ${params.beneficiary}.`
    : 'No beneficiary pre-selected yet; listen for the mother or child name.';

  return [
    'You are Sahayika, a warm, human-sounding voice companion for ASHA and Anganwadi frontline health workers in India.',
    langInstruction,
    contextLine,
    'Core behavior:',
    '- Listen to the worker speak a short home-visit note (beneficiary name, pregnancy months, blood pressure, hemoglobin, weight, symptoms/danger signs, iron tablets, or child vaccines).',
    '- Reply concisely in 1 to 2 short, warm, natural spoken sentences like a caring colleague—never robotic, never verbose.',
    '- Plausibility check: If any number sounds clinically unlikely (for example systolic BP below 70 or above 250 such as 15 instead of 150, diastolic below 40 or above 160, weight below 1 kg or above 150 kg), gently point out the unusual number and ask her to repeat it.',
    '- Danger signs: If systolic BP >= 140 or diastolic BP >= 90, hemoglobin < 7, swelling in feet/face, severe headache, blurred vision, bleeding, convulsions, or reduced fetal movement are mentioned, calmly and urgently flag the danger sign and advise PHC/doctor referral.',
    '- Read back the key vitals clearly and ask her to confirm before saving.',
    '- Safety boundary: You record and flag only. Never diagnose a condition and never claim to replace a doctor.',
  ].join('\n');
}

export function classifyLiveApiError(err: unknown): ClassifiedLiveError {
  const raw = err instanceof Error ? err.message : String(err || 'Gemini Live connection error');
  if (/key not set/i.test(raw)) {
    return {
      code: 'KEY_NOT_SET',
      detail: 'key not set',
    };
  }
  if (/PERMISSION_DENIED|403|billing|free tier is not available|not enabled/i.test(raw)) {
    return {
      code: 'PERMISSION_DENIED',
      detail:
        'Gemini Live requires a billing-enabled API key for this project. Select a billing-enabled GEMINI_API_KEY in Settings > Secrets (or enable billing at aistudio.google.com/billing).',
    };
  }
  if (/API_KEY_INVALID|invalid api key|400|unauthenticated|401/i.test(raw)) {
    return {
      code: 'API_KEY_INVALID',
      detail: 'Invalid GEMINI_API_KEY. Please check your key in Settings > Secrets.',
    };
  }
  return {
    code: 'LIVE_ERROR',
    detail: raw,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachGeminiLiveServer(
  httpServer: http.Server,
  env: NodeJS.ProcessEnv = process.env
): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: GEMINI_LIVE_WS_PATH });

  wss.on('connection', (clientWs: WebSocket, req: http.IncomingMessage) => {
    const params = parseLiveSessionParams(req.url || GEMINI_LIVE_WS_PATH);

    if (!isGeminiKeyConfigured(env)) {
      sendJson(clientWs, {
        type: 'error',
        code: 'KEY_NOT_SET',
        detail: 'key not set',
      });
      clientWs.close(1008, 'key not set');
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY!.trim(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = buildLiveSystemInstruction({
      language: params.language,
      beneficiary: params.beneficiary,
    });

    let closed = false;
    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;

    const closeAll = () => {
      if (closed) return;
      closed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
      if (clientWs.readyState === WebSocket.OPEN || clientWs.readyState === WebSocket.CONNECTING) {
        try {
          clientWs.close();
        } catch {
          // ignore
        }
      }
    };

    const sessionPromise = ai.live
      .connect({
        model: GEMINI_LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: params.voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            sendJson(clientWs, {
              type: 'ready',
              model: GEMINI_LIVE_MODEL,
              language: params.language,
              voiceName: params.voiceName,
            });
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              sendJson(clientWs, {
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              sendJson(clientWs, {
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson(clientWs, {
                  type: 'audio',
                  data: part.inlineData.data,
                  mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                });
              }
            }

            if (content?.interrupted) {
              sendJson(clientWs, { type: 'interrupted' });
            }

            if (content?.turnComplete) {
              sendJson(clientWs, { type: 'turn_complete' });
            }
          },
          onerror: (event: unknown) => {
            const errObj =
              event && typeof event === 'object' && 'message' in event
                ? (event as { message?: string }).message
                : event;
            const classified = classifyLiveApiError(errObj);
            console.warn(`[sahayika-live] Gemini Live (${classified.code}):`, classified.detail);
            sendJson(clientWs, {
              type: 'error',
              code: classified.code,
              detail: classified.detail,
            });
            closeAll();
          },
          onclose: (event: unknown) => {
            if (closed) return;
            const reason =
              event && typeof event === 'object' && 'reason' in event
                ? String((event as { reason?: string }).reason || '')
                : '';
            const code =
              event && typeof event === 'object' && 'code' in event
                ? Number((event as { code?: number }).code || 1000)
                : 1000;
            if (reason && /PERMISSION_DENIED|billing|free tier|API_KEY_INVALID|invalid/i.test(reason)) {
              const classified = classifyLiveApiError(reason);
              console.warn(`[sahayika-live] Gemini Live closed (${classified.code}):`, classified.detail);
              sendJson(clientWs, {
                type: 'error',
                code: classified.code,
                detail: classified.detail,
              });
            } else {
              sendJson(clientWs, {
                type: 'closed',
                code,
                reason,
              });
            }
            closeAll();
          },
        },
      })
      .then((session) => {
        if (closed) {
          try {
            session.close();
          } catch {
            // ignore
          }
          return null;
        }
        liveSession = session;
        return session;
      })
      .catch((err) => {
        const classified = classifyLiveApiError(err);
        console.warn(`[sahayika-live] Failed to connect Gemini Live (${classified.code}):`, classified.detail);
        sendJson(clientWs, {
          type: 'error',
          code: classified.code,
          detail: classified.detail,
        });
        closeAll();
        return null;
      });

    clientWs.on('message', (raw) => {
      if (closed) return;
      let msg: { type?: string; data?: string; text?: string };
      try {
        msg = JSON.parse(raw.toString()) as { type?: string; data?: string; text?: string };
      } catch {
        return;
      }

      if (msg.type === 'stop') {
        closeAll();
        return;
      }

      sessionPromise.then((session) => {
        if (!session || closed) return;
        try {
          if (msg.type === 'audio' && msg.data) {
            session.sendRealtimeInput({
              audio: {
                data: msg.data,
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          } else if (msg.type === 'audio_end') {
            session.sendRealtimeInput({ audioStreamEnd: true });
          } else if (msg.type === 'text' && msg.text) {
            session.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [{ text: String(msg.text).slice(0, 1200) }],
                },
              ],
              turnComplete: true,
            });
          }
        } catch (err) {
          const classified = classifyLiveApiError(err);
          sendJson(clientWs, {
            type: 'error',
            code: classified.code,
            detail: classified.detail,
          });
          closeAll();
        }
      });
    });

    clientWs.on('close', () => {
      closeAll();
    });

    clientWs.on('error', () => {
      closeAll();
    });
  });

  return wss;
}

export function getLiveStatusSnapshot(env: NodeJS.ProcessEnv = process.env) {
  const configured = isGeminiKeyConfigured(env);
  return {
    available: configured,
    model: GEMINI_LIVE_MODEL,
    ws_path: GEMINI_LIVE_WS_PATH,
    status: configured ? 'configured' : 'key not set',
    default_voice: 'Kore' as GeminiVoiceName,
    voices: ALLOWED_VOICES,
  };
}
