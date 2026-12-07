import {
  EXPRESSION_IDS,
  type CharacterDefinition,
  type ExpressionId,
} from '../../../shared/types';

// Cache-bust version query ensures browsers always load fresh transparent sprites
const ASSET_V = 'v2';

function makeExpressionMap(characterId: string): Record<ExpressionId, string> {
  return {
    laughing: `/assets/characters/${characterId}/laughing.png?${ASSET_V}`,
    sarcastic_smirk: `/assets/characters/${characterId}/sarcastic_smirk.png?${ASSET_V}`,
    shocked: `/assets/characters/${characterId}/shocked.png?${ASSET_V}`,
    funny_angry: `/assets/characters/${characterId}/funny_angry.png?${ASSET_V}`,
    facepalm: `/assets/characters/${characterId}/facepalm.png?${ASSET_V}`,
    thinking: `/assets/characters/${characterId}/thinking.png?${ASSET_V}`,
    sipping_tea: `/assets/characters/${characterId}/sipping_tea.png?${ASSET_V}`,
    clapping_sarcastic: `/assets/characters/${characterId}/clapping_sarcastic.png?${ASSET_V}`,
    mic_drop_cool: `/assets/characters/${characterId}/mic_drop_cool.png?${ASSET_V}`,
    evil_plotting: `/assets/characters/${characterId}/evil_plotting.png?${ASSET_V}`,
    checking_watch: `/assets/characters/${characterId}/checking_watch.png?${ASSET_V}`,
    celebrating_hype: `/assets/characters/${characterId}/celebrating_hype.png?${ASSET_V}`,
  };
}

/**
 * Extensible creative agency character roster (4 roles x 12 poses/emotions = 48 sprites).
 */
export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'manager',
    satireName: 'বড় সাহেব',
    roleTitle: 'Manager',
    shortTitle: 'BOSS.EXE',
    accentColor: '#FF5A36',
    surfaceTint: '#FFF1EC',
    defaultExpression: 'sipping_tea',
    hoverExpression: 'mic_drop_cool',
    expressions: makeExpressionMap('manager'),
  },
  {
    id: 'assistant_manager',
    satireName: 'ছোট সাহেব',
    roleTitle: 'Assistant Manager',
    shortTitle: 'NEXT.WEEK',
    accentColor: '#FFC93C',
    surfaceTint: '#FFF9E5',
    defaultExpression: 'laughing',
    hoverExpression: 'celebrating_hype',
    expressions: makeExpressionMap('assistant_manager'),
  },
  {
    id: 'team_leader',
    satireName: 'মেজো সাহেব',
    roleTitle: 'Team Leader',
    shortTitle: 'FINAL_V9',
    accentColor: '#3B82F6',
    surfaceTint: '#EFF6FF',
    defaultExpression: 'checking_watch',
    hoverExpression: 'evil_plotting',
    expressions: makeExpressionMap('team_leader'),
  },
  {
    id: 'co_team_leader',
    satireName: 'কচি সাহেব',
    roleTitle: 'Co-Team Leader',
    shortTitle: 'RESIZE.32',
    accentColor: '#2EC4B6',
    surfaceTint: '#ECFEFB',
    defaultExpression: 'sarcastic_smirk',
    hoverExpression: 'clapping_sarcastic',
    expressions: makeExpressionMap('co_team_leader'),
  },
];

export const WELCOME_CYCLE_POSES: ExpressionId[] = [
  'mic_drop_cool',
  'sipping_tea',
  'laughing',
  'evil_plotting',
  'clapping_sarcastic',
  'checking_watch',
  'celebrating_hype',
  'shocked',
];

/**
 * Exact 0.0009% probability of any answer ever being declared "Right" by Agency Logic.
 */
export const AGENCY_RIGHT_CHANCE = 0.000009;

export function rollAgencyMiracle(): boolean {
  return Math.random() < AGENCY_RIGHT_CHANCE;
}

export function pickRandomCharacter(previousCharacterId: string | null): CharacterDefinition {
  const pool =
    CHARACTERS.length > 1 && previousCharacterId
      ? CHARACTERS.filter((c) => c.id !== previousCharacterId)
      : CHARACTERS;

  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}

export function getCharacterById(id: string): CharacterDefinition {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

let preloaded = false;
export function preloadCharacterAssets(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;

  for (const char of CHARACTERS) {
    for (const expr of EXPRESSION_IDS) {
      const img = new Image();
      img.decoding = 'async';
      img.src = char.expressions[expr];
    }
  }
}

export const LOADING_QUIPS = [
  'বড় সাহেবের রুমে তোর পোর্টফোলিও নিয়ে হাসাহাসি চলছে...',
  'ক্লায়েন্টের ১৪ নম্বর রিভিশন লোড হচ্ছে... ধৈর্য ধর!',
  'Opportunity.exe খোঁজা হচ্ছে... Error 404!',
  'ছোট সাহেব চা খেয়ে নতুন রোস্ট রেডি করছে...',
  'Final_v99_RealFinal_LAST.psd ওপেন হচ্ছে...',
];

export const TERMS_SHORT_TEXT = 'Terms and conditions apply.';

export const TERMS_ROAST_CLAUSES: Array<{ code: string; title: string; body: string }> = [
  {
    code: 'RULE 01',
    title: 'এজেন্সিতে লজিক ও কমন সেন্স নিষিদ্ধ',
    body: 'ডিজাইন থিওরি, গ্রিড অ্যালাইনমেন্ট আর পোর্টফোলিও নিয়ে তর্ক করা সম্পূর্ণ অবৈধ। এখানে বড় সাহেবের মুড আর ক্লায়েন্টের "একটু পপ করুক"-ই চূড়ান্ত সত্য!',
  },
  {
    code: 'RULE 02',
    title: 'ইগো ড্যামেজ ও রিভিশন দায়ভার',
    body: 'বড় সাহেব, ছোট সাহেব, মেজো সাহেব বা কচি সাহেবের রোস্ট শুনে মন খারাপ হলে এক কাপ দুধ-চা খেয়ে Ctrl+Z চাপবি। এই গেম কোনো থেরাপি বিল দেবে না।',
  },
  {
    code: 'RULE 03',
    title: 'Portfolio & Increment নীতিমালা',
    body: 'তোর Behance যতই আগুন হোক, বড় প্রজেক্ট ও ইনক্রিমেন্ট অনির্দিষ্টকালের জন্য "Next Quarter"-এ পেন্ডিং থাকিবে। শুধু ৩২টা সাইজে ব্যানার রিসাইজ ১০০% গ্যারান্টেড।',
  },
  {
    code: 'RULE 04',
    title: 'বিকাল ৫:১৫ PM ছুটি শর্ত',
    body: 'ছোট সাহেব স্পষ্ট বলেছেন প্রতিদিন বিকাল ৫টা ১৫ মিনিটে অফিস থেকে বের হয়ে যেতে—তবে ৫:১৪-তে "একটা ছোট আর্জেন্ট চেঞ্জ" এলে ঘড়ির কাঁটা অটোমেটিক স্টপ হয়ে যাবে। ৫:১৫-তে ব্যাগ কাঁধে নিলে চোখে-চোখেই ফুল রোস্ট ফ্রি!',
  },
];
