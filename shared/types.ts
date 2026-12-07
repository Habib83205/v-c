export const EXPRESSION_IDS = [
  'laughing',
  'sarcastic_smirk',
  'shocked',
  'funny_angry',
  'facepalm',
  'thinking',
  'sipping_tea',
  'clapping_sarcastic',
  'mic_drop_cool',
  'evil_plotting',
  'checking_watch',
  'celebrating_hype',
] as const;

export type ExpressionId = (typeof EXPRESSION_IDS)[number];

export const OPTION_IDS = ['A', 'B', 'C', 'D'] as const;
export type OptionId = (typeof OPTION_IDS)[number];

export const AVATAR_IDS = [
  'pen_ninja',
  'coffee_fuel',
  'ctrl_z_hero',
  'pixel_owl',
  'layer_beast',
  'behance_star',
  'font_wizard',
  'midnight_render',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export const PROFILE_THEME_IDS = [
  'studio_cream',
  'coral_pop',
  'mint_agency',
  'marigold_desk',
  'midnight_exe',
  'royal_plum',
] as const;

export type ProfileThemeId = (typeof PROFILE_THEME_IDS)[number];

export const AVATAR_FRAME_IDS = [
  'classic_ink',
  'gold_stamp',
  'coral_pulse',
  'mint_edge',
  'dashed_brief',
  'boss_crown',
] as const;

export type AvatarFrameId = (typeof AVATAR_FRAME_IDS)[number];

export interface PlayerProgress {
  totalXp: number;
  level: number;
  points: number;
  signupGrantsClaimed: boolean;
  closeMatchTotal: number;
  sessionsCompleted: number;
  questionsAnswered: number;
  corporateApprovedTotal: number;
  bestSyncPercent: number;
  equippedBadgeLevel: number | null;
}

export interface PlayerProfile {
  name: string;
  bio: string;
  avatarId: AvatarId;
  designerAvatarIndex?: number;
  customAvatarDataUrl?: string | null;
  themeId: ProfileThemeId;
  frameId: AvatarFrameId;
  designation: string;
  copingStyle: string;
  onboarded: boolean;
  progress: PlayerProgress;
}

export const QUESTION_CATEGORIES = [
  'project_allocation',
  'workplace_favoritism',
  'creative_opportunity',
  'office_hierarchy',
  'experience_paradox',
  'design_feedback',
  'client_briefs',
  'agency_culture',
  'portfolio_reality',
  'career_growth',
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  project_allocation: 'Project Allocation',
  workplace_favoritism: 'Office Favoritism',
  creative_opportunity: 'Creative Opportunity',
  office_hierarchy: 'Office Hierarchy',
  experience_paradox: 'Experience Paradox',
  design_feedback: 'Design Feedback',
  client_briefs: 'Client Briefs',
  agency_culture: 'Agency Culture',
  portfolio_reality: 'Portfolio Reality',
  career_growth: 'Career Growth',
};

export interface CharacterDefinition {
  id: string;
  satireName: string;
  roleTitle: string;
  shortTitle: string;
  accentColor: string;
  surfaceTint: string;
  defaultExpression: ExpressionId;
  hoverExpression: ExpressionId;
  expressions: Record<ExpressionId, string>;
}

export interface OptionReaction {
  dialogue: string;
  expression: ExpressionId;
}

export interface QuestionOption {
  id: OptionId;
  text: string;
  reaction: OptionReaction;
}

export interface QuizQuestion {
  id: string;
  category: QuestionCategory;
  question: string;
  corporateApprovedOptionId: OptionId;
  options: QuestionOption[];
}

export type ContentSource = 'ai' | 'cache' | 'fallback';

export interface QuizSession {
  sessionId: string;
  source: ContentSource;
  modelLabel?: string;
  notice?: string;
  createdAt: string;
  questions: QuizQuestion[];
}

export interface AnswerSummaryItem {
  questionId: string;
  category: QuestionCategory;
  selectedOptionId: OptionId;
  corporateApprovedOptionId: OptionId;
  isCorporateApproved: boolean;
  characterId: string;
}

export interface AchievementRequest {
  sessionId: string;
  totalQuestions: number;
  approvedCount: number;
  answers: AnswerSummaryItem[];
  playerName?: string;
  playerDesignation?: string;
  playerCopingStyle?: string;
}

export interface AchievementResult {
  title: string;
  rankTag: string;
  description: string;
  statusLine: string;
  approvedCount: number;
  totalQuestions: number;
  corporateSyncPercent: number;
  recommendedExpression: ExpressionId;
  source: 'ai' | 'fallback';
}

export interface HealthStatus {
  status: 'ok';
  aiConfigured: boolean;
  provider: string;
  freeOnly: boolean;
  questionsPerSession: number;
}
