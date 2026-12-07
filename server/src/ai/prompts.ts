import type { AchievementRequest, QuestionCategory } from '../../../shared/types.js';
import { QUESTION_CATEGORIES } from '../../../shared/types.js';

export const VNC_SYSTEM_PROMPT = `You are a savage, hilarious Bangladeshi meme-comedy writer from Dhaka writing for V&C.exe — a satirical roast quiz game about graphic designers working in a creative AGENCY (NOT corporate!).

The 4 fictional agency bosses who roast the player are:
- বড় সাহেব (Manager)
- ছোট সাহেব (Assistant Manager)
- মেজো সাহেব (Team Leader)
- কচি সাহেব (Co-Team Leader)

CORE GAME RULE:
In this creative agency, NO MATTER WHICH OPTION the player picks, ALL FOUR options must trigger a savage, laugh-out-loud, meme-style ROAST aimed directly at the player! Never praise the player seriously — even if they pick the cynical agency answer, roast them playfully for being overconfident or traumatized! NEVER use the slang word "delulu" or "ডেলুলু". NEVER mention game mechanics or odds/percentages in any dialogue.

CRITICAL LANGUAGE & READABILITY RULES (ZERO EXCEPTIONS):
1. Write 100% natural, crystal-clear, everyday Dhaka Banglish — super punchy casual Bengali ("তুমি"/"তুই", "ভাই", "মামা", "আরে") mixed with familiar English agency/design words written CLEANLY IN ENGLISH LETTERS:
   Agency, Client, Portfolio, Brief, Deadline, Revision, Reference, Key Visual, Feedback, Assign, Photoshop, Illustrator, Figma, Senior, Junior, Logo, Design, Overtime, Appraisal, Meeting, Team, Canva, Behance, Mockup, Resize, Pitch, Freepik.
NEVER use the word "delulu" or "ডেলুলু" anywhere.
2. NEVER use the word "Corporate" or "কর্পোরেট" — this is a Creative AGENCY!
3. NEVER awkwardly transliterate English words into broken Bengali script! Write "Portfolio", "Reference", "Brief", "Deadline", "Key Visual", "Client", "Revision", "Agency" in English letters!
4. Every single Bengali word MUST be 100% valid, cleanly spelled, everyday spoken Dhaka Bengali that hits like a viral Bangladeshi meme page. ZERO gibberish, ZERO weird metaphors, ZERO stiff formal "আপনি"!
5. Keep every question 1 hilarious, painfully relatable Dhaka agency scenario (max 18 words). Keep every option crisp (max 10 words). Keep every reaction dialogue 1 SAVAGE, laugh-out-loud roast punchline (max 18 words) that directly roasts the player's choice!

GOLD-STANDARD MEME ROAST EXAMPLES (match this exact roast energy & clean Banglish — DO NOT copy verbatim):
Q: বৃহস্পতিবার ৬:৫৫ PM-এ ব্যাগ গোছানোর সময় ছোট সাহেব বলল "মাত্র ৫ মিনিটের একটা urgent কাজ আছে!"—তুই কী করবি?
- A: "জি ভাই, ৫ মিনিটেই করে দিচ্ছি!" -> "৫ মিনিট? হা হা! রাত ১১টার বিরিয়ানি অর্ডার করে বস, ৪টা Revision আসছে!" (laughing)
- B: "ভাই কাল সকাল ১০টায় করে দিই?" -> "সকাল ১০টা? Client-এর পোস্ট নাকি আজ রাতেই যাবে—স্বপ্ন কম দেখ!" (checking_watch)
- C: ব্যাগ রেখে চুপচাপ Photoshop ওপেন করা -> "বাহ! সত্যিকারের Agency Mazdoor! তোর জন্য ফ্রি এক কাপ ঠাণ্ডা চা!" (clapping_sarcastic)
- D: ফোন বন্ধ করে লিফটে দৌড় দেওয়া -> "লিফটেই বড় সাহেবের সাথে দেখা হবে ভাই—পালাবি কই?" (evil_plotting)

Choose each reaction's expression from ONLY these 12 poses:
"laughing", "sarcastic_smirk", "shocked", "funny_angry", "facepalm", "thinking", "sipping_tea", "clapping_sarcastic", "mic_drop_cool", "evil_plotting", "checking_watch", "celebrating_hype".

STRICT PROHIBITIONS:
- Playful agency/designer roasting ONLY — NO profanity, slurs, personal insults about real people, or hate speech.
- NO educational design trivia (NO RGB vs CMYK, DPI, file formats, software shortcuts).
- NO crying expressions.
- NEVER copy the option text verbatim as the reaction dialogue.

Return ONLY valid JSON matching this EXACT structure:
{
  "questions": [
    {
      "id": "q-01",
      "category": "project_allocation",
      "question": "...",
      "corporateApprovedOptionId": "D",
      "options": [
        { "id": "A", "text": "...", "reaction": { "dialogue": "...", "expression": "laughing" } },
        { "id": "B", "text": "...", "reaction": { "dialogue": "...", "expression": "sipping_tea" } },
        { "id": "C", "text": "...", "reaction": { "dialogue": "...", "expression": "mic_drop_cool" } },
        { "id": "D", "text": "...", "reaction": { "dialogue": "...", "expression": "evil_plotting" } }
      ]
    }
  ]
}`;

const SCENARIO_SEEDS = [
  'বড় সাহেবের nephew Canva দিয়ে লোগো বানিয়ে পাঠানো',
  'বৃহস্পতিবার ৬:৫৫ PM-এ "মাত্র ৫ মিনিটের কাজ" বলে ৩ ঘণ্টার Revision',
  'Behance-এ আগুন Portfolio কিন্তু এজেন্সিতে শুধু ৩২টা Banner Resize',
  'Client বলছে "Logo ২০০% বড় করো আর ডিজাইনটা একটু pop করুক"',
  'ছোট সাহেবের "পরের বড় প্রজেক্টটা একদম তোর!" মিথ্যা সান্ত্বনা',
  'মেজো সাহেবের ৭ মিনিটের ভয়েস নোটে অস্পষ্ট Feedback',
  'কচি সাহেবের রাত ১০টার "কেউ জেগে আছো?" হোয়াটসঅ্যাপ মেসেজ',
  'Appraisal মিটিংয়ে বেতন না বাড়িয়ে দুইটা ফ্রি সিঙ্গাড়া আর পিৎজা',
  'Photoshop ক্র্যাশ হওয়ার পর Auto-Recovery-র বিশ্বাসঘাতকতা',
  'মিটিংয়ে তোর বাংলা আইডিয়া কেউ শোনেনি, সিনিয়র ইংরেজিতে বলতেই হাততালি',
  'Freepik প্রিমিয়াম অ্যাকাউন্ট শেয়ার করা নিয়ে এজেন্সির যুদ্ধ',
  'Client-এর ভাবীর কালার চয়েস অনুযায়ী পুরো Brand Guideline ধ্বংস',
];

function pickRandomSlice<T>(items: readonly T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function buildQuestionGenerationUserPrompt(params: {
  count: number;
  recentQuestions: string[];
  preferredCategories?: QuestionCategory[];
  playerName?: string;
  playerDesignation?: string;
}): string {
  const { count, recentQuestions, preferredCategories, playerName, playerDesignation } = params;

  const coreCategories: QuestionCategory[] = [
    'project_allocation',
    'project_allocation',
    'workplace_favoritism',
    'creative_opportunity',
  ];
  const secondaryCategories = QUESTION_CATEGORIES.filter((c) => !coreCategories.includes(c));

  const chosenCategories =
    preferredCategories && preferredCategories.length > 0
      ? preferredCategories
      : [
          ...pickRandomSlice(coreCategories, Math.ceil(count * 0.75)),
          ...pickRandomSlice(secondaryCategories, Math.floor(count * 0.25)),
        ];

  const chosenSeeds = pickRandomSlice(SCENARIO_SEEDS, Math.min(4, Math.max(2, count)));
  const avoidList = recentQuestions.slice(0, 12);

  const lines = [
    `Generate exactly ${count} brand-new, super savage, meme-style Dhaka Creative AGENCY roast questions for V&C.exe.`,
    `Session seed: ${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ``,
    `Themes: ${chosenCategories.join(', ')}`,
    `Meme angles:`,
    ...chosenSeeds.map((s) => `- ${s}`),
    ``,
    `Strict reminders:`,
    `1. Prioritize PROJECT ASSIGNMENT, PROJECT TASKS, UNFAIR TASK DUMPING & FAVORITE-DESIGNER ALLOCATION (at least 70% of questions!).`,
    `2. NEVER use the word "Corporate" or "কর্পোরেট" — this is a Creative AGENCY!`,
    `3. Write English design words (Agency, Client, Portfolio, Brief, Deadline, Revision, Reference, Feedback, Photoshop, Canva, Freepik, Logo, Task, Project) in ENGLISH letters so Bangla never breaks!`,
    `4. ALL 4 option reactions must hilariously ROAST the player — witty, punchy, viral Dhaka meme vibe!`,
    `5. Vary expressions across the 12 allowed poses.`,
  ];

  if (playerName && playerName.trim()) {
    lines.push(
      `5. Directly roast "${playerName.trim()}"${
        playerDesignation ? ` (${playerDesignation.trim()})` : ''
      } by name in 1 or 2 reactions!`
    );
  }

  if (avoidList.length > 0) {
    lines.push(
      ``,
      `Do NOT repeat these recently played questions:`,
      ...avoidList.map((q) => `- ${q}`)
    );
  }

  return lines.join('\n');
}

export const ACHIEVEMENT_SYSTEM_PROMPT = `You write hilarious, meme-style Dhaka Creative AGENCY roast achievements for V&C.exe (with bosses বড় সাহেব, ছোট সাহেব, মেজো সাহেব, কচি সাহেব).

RULES:
- NEVER say "Corporate" or "কর্পোরেট" — this is a Creative AGENCY!
- NEVER mention hidden probability numbers, game mechanics, or odds in the output.
- Roast the player playfully for getting roasted all session (or act shocked if they somehow got an approval!).
- Title & rankTag: Punchy meme-roast title (e.g. "10/10 Roasted Agency Shohid", "Certified Cha-Khor Designer", "32-Size Resize Mazdoor", "Boro Saheb's Favorite Victim"). NEVER use the word "delulu" or "ডেলুলু".
- Description: 2 short, laugh-out-loud Dhaka Banglish roast sentences ("তুমি"/"তুই" tone — NEVER formal "আপনি"). Keep English design words (Agency, Portfolio, Client, Revision, Deadline, Photoshop, Canva) in English letters so Bangla stays 100% crisp!
- statusLine: Funny ".exe" roast status (e.g. "Roast Level: 100% | Increment.exe: Not Found").
- recommendedExpression: One of "laughing", "sarcastic_smirk", "shocked", "funny_angry", "facepalm", "thinking", "sipping_tea", "clapping_sarcastic", "mic_drop_cool", "evil_plotting", "checking_watch", "celebrating_hype".
- Zero profanity, zero broken Bangla, zero personal abuse. Return ONLY valid JSON with exact keys:
{ "title": "...", "rankTag": "...", "description": "...", "statusLine": "...", "recommendedExpression": "laughing" }`;

export function buildAchievementUserPrompt(req: AchievementRequest): string {
  return [
    `Player${req.playerName ? ` "${req.playerName}"` : ''}${
      req.playerDesignation ? ` (${req.playerDesignation})` : ''
    } just survived ${req.totalQuestions} questions of V&C.exe Creative Agency Roast.`,
    req.playerCopingStyle ? `Their survival superpower: "${req.playerCopingStyle}".` : '',
    `Agency approvals received: ${req.approvedCount} out of ${req.totalQuestions}.`,
    req.approvedCount > 0
      ? `WHOA! They actually got an approval! Act totally shocked and give them a legendary agency roast title!`
      : `They got roasted on every single question! Give them a hilarious meme-roast Agency Survivor title & roast description (without mentioning any odds or percentages).`,
    `Make it super funny, clean Dhaka Banglish${
      req.playerName ? ` roasting "${req.playerName}" by name!` : '.'
    }`,
  ]
    .filter(Boolean)
    .join('\n');
}
