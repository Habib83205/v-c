import type { AppConfig } from '../config.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StructuredCompletionOptions {
  messages: ChatMessage[];
  jsonSchema: {
    name: string;
    strict: boolean;
    schema: Record<string, unknown>;
  };
  temperature?: number;
  maxTokens?: number;
}

export class AIProviderError extends Error {
  public readonly statusCode?: number;
  public readonly retryable: boolean;
  public readonly isRateLimit: boolean;

  constructor(
    message: string,
    opts: { statusCode?: number; retryable?: boolean; isRateLimit?: boolean } = {}
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.statusCode = opts.statusCode;
    this.retryable = Boolean(opts.retryable);
    this.isRateLimit = Boolean(opts.isRateLimit);
  }
}

function isReasoningModel(model: string): boolean {
  const lower = model.toLowerCase();
  // On Groq, only gpt-oss reasoning models accept reasoning_effort
  return lower.includes('gpt-oss');
}

function supportsStrictJsonSchema(provider: string, model: string): boolean {
  const lower = model.toLowerCase();
  // On Groq, gpt-oss models support strict json_schema; Qwen 3.8 works cleanly with json_object
  if (provider === 'groq' && lower.includes('qwen')) {
    return false;
  }
  return true;
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface StructuredCompletionResult<T> {
  data: T;
  modelUsed: string;
}

export class LLMProviderClient {
  private readonly config: AppConfig;
  private lastModelUsed: string;

  constructor(config: AppConfig) {
    this.config = config;
    this.lastModelUsed = config.aiModel;
  }

  public isAvailable(): boolean {
    return this.config.aiConfigured;
  }

  public getPublicModelLabel(modelOverride?: string): string {
    const providerName =
      this.config.aiProvider === 'groq'
        ? 'GroqCloud'
        : this.config.aiProvider === 'xai'
          ? 'xAI'
          : 'OpenRouter';
    return `${providerName} · ${modelOverride || this.lastModelUsed}`;
  }

  public async completeJson<T>(options: StructuredCompletionOptions): Promise<T> {
    if (!this.config.aiConfigured) {
      throw new AIProviderError(
        this.config.aiBlockedReason || 'AI provider is not configured.',
        { retryable: false }
      );
    }

    const candidateModels = [this.config.aiModel, ...this.config.aiFallbackModels];
    let lastError: Error | null = null;

    for (const model of candidateModels) {
      try {
        const result = await this.completeJsonWithModel<T>(model, options);
        this.lastModelUsed = model;
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        lastError = error;

        // If auth failed (401/403), don't waste calls trying other models
        if (
          error instanceof AIProviderError &&
          (error.statusCode === 401 || error.statusCode === 403)
        ) {
          throw error;
        }

        if (candidateModels.length > 1 && model !== candidateModels[candidateModels.length - 1]) {
          console.warn(
            `[V&C.exe] Model "${model}" unavailable (${
              error instanceof AIProviderError ? error.statusCode ?? error.message : error.name
            }); trying next configured high-tier model...`
          );
        }
      }
    }

    throw lastError ?? new AIProviderError('AI completion failed.');
  }

  private async completeJsonWithModel<T>(
    model: string,
    options: StructuredCompletionOptions
  ): Promise<T> {
    let useStrictSchema = supportsStrictJsonSchema(this.config.aiProvider, model);
    let useReasoningParam = this.config.aiProvider === 'groq' && isReasoningModel(model);
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.config.aiMaxRetries; attempt++) {
      try {
        const rawText = await this.executeRequest(
          model,
          options,
          useStrictSchema,
          useReasoningParam
        );
        const cleaned = stripJsonCodeFences(rawText);
        return JSON.parse(cleaned) as T;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        lastError = error;

        // If provider rejected json_schema or reasoning_effort (HTTP 400), degrade parameter cleanly
        if (error instanceof AIProviderError && error.statusCode === 400) {
          if (useStrictSchema) {
            useStrictSchema = false;
            continue;
          }
          if (useReasoningParam) {
            useReasoningParam = false;
            continue;
          }
        }

        const canRetry =
          attempt < this.config.aiMaxRetries &&
          (error instanceof AIProviderError ? error.retryable : error instanceof SyntaxError);

        if (!canRetry) {
          break;
        }

        const baseDelay = error instanceof AIProviderError && error.isRateLimit ? 1400 : 750;
        const backoffMs = Math.min(4500, baseDelay * Math.pow(2, attempt) + Math.random() * 350);
        await sleep(backoffMs);
      }
    }

    throw lastError ?? new AIProviderError(`AI completion failed for model ${model}.`);
  }

  private async executeRequest(
    model: string,
    options: StructuredCompletionOptions,
    useStrictSchema: boolean,
    useReasoningParam: boolean
  ): Promise<string> {
    const endpoint = `${this.config.aiBaseUrl}/chat/completions`;
    const body: Record<string, unknown> = {
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.9,
      max_tokens: options.maxTokens ?? 4096,
      response_format: useStrictSchema
        ? {
            type: 'json_schema',
            json_schema: options.jsonSchema,
          }
        : { type: 'json_object' },
    };

    if (useReasoningParam) {
      body.reasoning_effort = this.config.aiReasoningEffort;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.config.aiApiKey}`,
    };

    if (this.config.aiProvider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://vnc-exe.local';
      headers['X-Title'] = 'V&C.exe Satirical Quiz';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.aiTimeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const status = response.status;
        // Read error snippet internally only — never expose raw upstream messages to players
        let providerHint = `HTTP ${status}`;
        try {
          const errJson = (await response.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) {
            providerHint = `HTTP ${status}: ${errJson.error.message.slice(0, 140)}`;
          }
        } catch {
          // ignore unparseable error bodies
        }

        const isRateLimit = status === 429;
        const retryable = isRateLimit || status >= 500 || status === 408;

        throw new AIProviderError(`LLM request failed (${providerHint})`, {
          statusCode: status,
          retryable,
          isRateLimit,
        });
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };

      const content = payload.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new AIProviderError('LLM returned an empty response body.', { retryable: true });
      }

      return content;
    } catch (err) {
      if (err instanceof AIProviderError) {
        throw err;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        throw new AIProviderError('LLM request timed out.', { retryable: true });
      }
      throw new AIProviderError('Network error reaching AI provider.', { retryable: true });
    } finally {
      clearTimeout(timer);
    }
  }
}
