import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from explicit VNC_ENV_PATH or repo root (works both from server/src and server/dist/server/src)
const possibleEnvPaths = [
  ...(process.env.VNC_ENV_PATH ? [path.resolve(process.env.VNC_ENV_PATH)] : []),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '..', '.env'),
  path.resolve(__dirname, '..', '..', '.env'),
  path.resolve(__dirname, '..', '..', '..', '..', '.env'),
];

for (const envPath of possibleEnvPaths) {
  dotenv.config({ path: envPath, override: false });
}

export type AIProvider = 'groq' | 'xai' | 'openrouter';
export type ReasoningEffort = 'low' | 'medium' | 'high';

/**
 * Curated allowlist of GroqCloud models confirmed eligible on the free tier.
 * Administrators can swap AI_MODEL to any of these in .env without code changes.
 * When AI_FREE_ONLY=true, non-free models are blocked and never silently switched to paid models.
 */
export const FREE_TIER_GROQ_MODELS = new Set<string>([
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'qwen/qwen3-32b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'moonshotai/kimi-k2-instruct',
  'gemma2-9b-it',
]);

export interface AppConfig {
  port: number;
  corsOrigins: string[];
  aiProvider: AIProvider;
  aiBaseUrl: string;
  aiModel: string;
  aiFallbackModels: string[];
  aiReasoningEffort: ReasoningEffort;
  aiApiKey: string;
  aiFreeOnly: boolean;
  aiFreeTierAllowed: boolean;
  aiBlockedReason?: string;
  aiConfigured: boolean;
  questionsPerSession: number;
  aiTimeoutMs: number;
  aiMaxRetries: number;
  dataDir: string;
}

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === '') return defaultValue;
  return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function parseIntClamped(
  value: string | undefined,
  defaultValue: number,
  min: number,
  max: number
): number {
  if (!value) return defaultValue;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return defaultValue;
  return Math.max(min, Math.min(max, parsed));
}

function sanitizeApiKey(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.toUpperCase().includes('YOUR_API_KEY') ||
    trimmed.toUpperCase().includes('YOUR_XAI_API_KEY') ||
    trimmed.toUpperCase().includes('YOUR_OPENROUTER_API_KEY') ||
    trimmed === 'changeme'
  ) {
    return '';
  }
  return trimmed;
}

function defaultBaseUrl(provider: AIProvider): string {
  switch (provider) {
    case 'xai':
      return 'https://api.x.ai/v1';
    case 'openrouter':
      return 'https://openrouter.ai/api/v1';
    case 'groq':
    default:
      return 'https://api.groq.com/openai/v1';
  }
}

function checkFreeTierPolicy(
  provider: AIProvider,
  model: string,
  freeOnly: boolean
): { allowed: boolean; reason?: string } {
  if (!freeOnly) {
    return { allowed: true };
  }

  if (provider === 'groq') {
    if (FREE_TIER_GROQ_MODELS.has(model)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Model "${model}" is not in the verified Groq free-tier allowlist while AI_FREE_ONLY=true.`,
    };
  }

  if (provider === 'openrouter') {
    if (model.endsWith(':free')) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `OpenRouter model "${model}" must end with ":free" while AI_FREE_ONLY=true.`,
    };
  }

  // xAI does not offer an unrestricted free tier; never silently use paid endpoints
  return {
    allowed: false,
    reason: `Provider "xai" requires AI_FREE_ONLY=false to prevent accidental paid API usage.`,
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const rawProvider = (env.AI_PROVIDER || 'groq').trim().toLowerCase();
  const aiProvider: AIProvider =
    rawProvider === 'xai' || rawProvider === 'openrouter' ? rawProvider : 'groq';

  const aiBaseUrl = (env.AI_BASE_URL || defaultBaseUrl(aiProvider)).trim().replace(/\/+$/, '');
  const aiModel = (env.AI_MODEL || 'qwen/qwen3.8-27b').trim();

  const rawFallbacks = (env.AI_FALLBACK_MODELS || '').trim();
  const parsedFallbacks = rawFallbacks
    .split(',')
    .map((m) => m.trim())
    .filter((m) => Boolean(m) && m !== aiModel);

  const rawEffort = (env.AI_REASONING_EFFORT || 'low').trim().toLowerCase();
  const aiReasoningEffort: ReasoningEffort =
    rawEffort === 'high' || rawEffort === 'medium' ? rawEffort : 'low';

  const aiFreeOnly = parseBool(env.AI_FREE_ONLY, true);

  // Filter fallback models through the same AI_FREE_ONLY policy so paid models are never silently used
  const aiFallbackModels = parsedFallbacks.filter(
    (m) => checkFreeTierPolicy(aiProvider, m, aiFreeOnly).allowed
  );

  let rawKey = '';
  if (aiProvider === 'groq') rawKey = env.GROQ_API_KEY || '';
  else if (aiProvider === 'xai') rawKey = env.XAI_API_KEY || '';
  else if (aiProvider === 'openrouter') rawKey = env.OPENROUTER_API_KEY || '';

  const aiApiKey = sanitizeApiKey(rawKey);
  const policy = checkFreeTierPolicy(aiProvider, aiModel, aiFreeOnly);

  const corsRaw = (env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').trim();
  const corsOrigins = corsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Automatically allow same-project Vercel deployment origins
  for (const host of [env.VERCEL_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (host) {
      const origin = host.startsWith('http') ? host : `https://${host}`;
      if (!corsOrigins.includes(origin)) corsOrigins.push(origin);
    }
  }

  // Store lightweight runtime cache/history in VNC_DATA_DIR (desktop .exe),
  // /tmp on read-only Vercel Serverless Functions, or server/data/runtime locally
  const dataDir = env.VNC_DATA_DIR
    ? path.resolve(env.VNC_DATA_DIR)
    : env.VERCEL
      ? path.join(os.tmpdir(), 'vnc-runtime')
      : path.resolve(__dirname, '..', '..', 'data', 'runtime');

  return {
    port: parseIntClamped(env.PORT, 3001, 1024, 65535),
    corsOrigins,
    aiProvider,
    aiBaseUrl,
    aiModel,
    aiFallbackModels,
    aiReasoningEffort,
    aiApiKey,
    aiFreeOnly,
    aiFreeTierAllowed: policy.allowed,
    aiBlockedReason: policy.reason,
    aiConfigured: Boolean(aiApiKey) && policy.allowed,
    questionsPerSession: parseIntClamped(env.QUESTIONS_PER_SESSION, 10, 5, 15),
    aiTimeoutMs: parseIntClamped(env.AI_TIMEOUT_MS, 28000, 5000, 60000),
    aiMaxRetries: parseIntClamped(env.AI_MAX_RETRIES, 2, 0, 4),
    dataDir,
  };
}
