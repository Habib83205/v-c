import { z } from 'zod';
import {
  EXPRESSION_IDS,
  OPTION_IDS,
  QUESTION_CATEGORIES,
  type ExpressionId,
  type QuestionCategory,
} from '../../../shared/types.js';
import {
  hasBrokenBengaliText,
  isQuestionTextClean,
  sanitizeBanglishText,
} from './bengaliGuard.js';

const EXPRESSION_ALIAS_MAP: Record<string, ExpressionId> = {
  laughing: 'laughing',
  exaggerated_laughing: 'laughing',
  laugh: 'laughing',
  haha: 'laughing',
  sarcastic_smirk: 'sarcastic_smirk',
  smirk: 'sarcastic_smirk',
  sarcastic: 'sarcastic_smirk',
  smug: 'sarcastic_smirk',
  shocked: 'shocked',
  surprised: 'shocked',
  gasp: 'shocked',
  funny_angry: 'funny_angry',
  angry: 'funny_angry',
  annoyed: 'funny_angry',
  grumpy: 'funny_angry',
  facepalm: 'facepalm',
  disappointed: 'facepalm',
  thinking: 'thinking',
  confused: 'thinking',
  confused_thinking: 'thinking',
  puzzled: 'thinking',
  sipping_tea: 'sipping_tea',
  tea: 'sipping_tea',
  coffee: 'sipping_tea',
  sipping_coffee: 'sipping_tea',
  clapping_sarcastic: 'clapping_sarcastic',
  clapping: 'clapping_sarcastic',
  slow_clap: 'clapping_sarcastic',
  clap: 'clapping_sarcastic',
  mic_drop_cool: 'mic_drop_cool',
  cool: 'mic_drop_cool',
  sunglasses: 'mic_drop_cool',
  deal_with_it: 'mic_drop_cool',
  evil_plotting: 'evil_plotting',
  plotting: 'evil_plotting',
  scheming: 'evil_plotting',
  mischievous: 'evil_plotting',
  checking_watch: 'checking_watch',
  watch: 'checking_watch',
  impatient: 'checking_watch',
  deadline: 'checking_watch',
  celebrating_hype: 'celebrating_hype',
  celebrating: 'celebrating_hype',
  hype: 'celebrating_hype',
  thumbs_up: 'celebrating_hype',
};

const CATEGORY_SET = new Set<string>(QUESTION_CATEGORIES);

export function normalizeExpression(raw: unknown): ExpressionId {
  if (typeof raw !== 'string') return 'sarcastic_smirk';
  const key = raw.trim().toLowerCase().replace(/[\s/-]+/g, '_');
  return EXPRESSION_ALIAS_MAP[key] ?? 'sarcastic_smirk';
}

export function normalizeCategory(raw: unknown): QuestionCategory {
  if (typeof raw === 'string') {
    const key = raw.trim().toLowerCase().replace(/[\s/-]+/g, '_');
    if (CATEGORY_SET.has(key)) {
      return key as QuestionCategory;
    }
  }
  return 'project_allocation';
}

const cleanString = (min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? sanitizeBanglishText(v) : v),
    z
      .string()
      .trim()
      .min(min)
      .max(max)
      .refine((s) => !hasBrokenBengaliText(s), {
        message: 'Text contains broken Bengali Unicode or invalid characters.',
      })
  );

export const OptionReactionSchema = z.object({
  dialogue: cleanString(6, 240),
  expression: z.preprocess(normalizeExpression, z.enum(EXPRESSION_IDS)),
});

export const QuestionOptionSchema = z.preprocess(
  (raw) => {
    if (raw && typeof raw === 'object' && !('reaction' in raw)) {
      const rec = raw as Record<string, unknown>;
      if (typeof rec.dialogue === 'string') {
        return {
          id: rec.id,
          text: rec.text,
          reaction: {
            dialogue: rec.dialogue,
            expression: rec.expression ?? 'sarcastic_smirk',
          },
        };
      }
    }
    return raw;
  },
  z.object({
    id: z.enum(OPTION_IDS),
    text: cleanString(2, 160),
    reaction: OptionReactionSchema,
  })
);

export const QuizQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    category: z.preprocess(normalizeCategory, z.enum(QUESTION_CATEGORIES)),
    question: cleanString(12, 260),
    corporateApprovedOptionId: z.enum(OPTION_IDS),
    options: z.array(QuestionOptionSchema).length(4),
  })
  .superRefine((q, ctx) => {
    const ids = new Set(q.options.map((o) => o.id));
    if (ids.size !== 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Options must have unique IDs A, B, C, and D.',
      });
    }
    const texts = new Set(q.options.map((o) => o.text.trim().toLowerCase()));
    if (texts.size < 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'All four option texts must be distinct.',
      });
    }
    if (!isQuestionTextClean(q)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Question failed Bengali readability and punchline quality check.',
      });
    }
  });

export const GeneratedBatchSchema = z.object({
  questions: z.array(QuizQuestionSchema).min(1).max(20),
});

export const GeneratedAchievementSchema = z.object({
  title: cleanString(4, 70),
  rankTag: cleanString(3, 44),
  description: cleanString(20, 320),
  statusLine: cleanString(6, 90),
  recommendedExpression: z.preprocess(normalizeExpression, z.enum(EXPRESSION_IDS)),
});

/**
 * Strict JSON Schema passed to Groq / OpenAI-compatible structured outputs.
 */
export const QUESTION_BATCH_JSON_SCHEMA = {
  name: 'vnc_quiz_question_batch',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      questions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            category: {
              type: 'string',
              enum: [...QUESTION_CATEGORIES],
            },
            question: { type: 'string' },
            corporateApprovedOptionId: {
              type: 'string',
              enum: [...OPTION_IDS],
            },
            options: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', enum: [...OPTION_IDS] },
                  text: { type: 'string' },
                  reaction: {
                    type: 'object',
                    properties: {
                      dialogue: { type: 'string' },
                      expression: {
                        type: 'string',
                        enum: [...EXPRESSION_IDS],
                      },
                    },
                    required: ['dialogue', 'expression'],
                    additionalProperties: false,
                  },
                },
                required: ['id', 'text', 'reaction'],
                additionalProperties: false,
              },
            },
          },
          required: ['id', 'category', 'question', 'corporateApprovedOptionId', 'options'],
          additionalProperties: false,
        },
      },
    },
    required: ['questions'],
    additionalProperties: false,
  },
} as const;

export const ACHIEVEMENT_JSON_SCHEMA = {
  name: 'vnc_final_achievement',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      rankTag: { type: 'string' },
      description: { type: 'string' },
      statusLine: { type: 'string' },
      recommendedExpression: {
        type: 'string',
        enum: [...EXPRESSION_IDS],
      },
    },
    required: ['title', 'rankTag', 'description', 'statusLine', 'recommendedExpression'],
    additionalProperties: false,
  },
} as const;

/**
 * Guardrail filter: rejects educational/design-theory trivia if an LLM drifts off-concept.
 */
const TRIVIA_PATTERNS = [
  /\b(rgb\s*(vs|versus|or)\s*cmyk|cmyk\s*(vs|versus|or)\s*rgb)\b/i,
  /\b(what\s+is\s+dpi|300\s*dpi|72\s*dpi|ppi\s*stand\s*for)\b/i,
  /\b(vector\s*(vs|versus)\s*raster|raster\s*(vs|versus)\s*vector)\b/i,
  /\b(shortcut\s+key\s+(for|to|of)|which\s+keyboard\s+shortcut|keyboard\s+shortcut\s+for)\b/i,
  /\b(hex\s+code\s+for|color\s+wheel\s+complementary|kerning\s+definition)\b/i,
];

export function isOffTopicTrivia(questionText: string): boolean {
  return TRIVIA_PATTERNS.some((re) => re.test(questionText));
}
