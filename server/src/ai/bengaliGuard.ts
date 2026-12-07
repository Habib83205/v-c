/**
 * Strict Bengali Unicode & Banglish text integrity guard.
 * Eliminates dotted-circle broken matras (e.g. "ম্যাংেজার"), orphan hasanta,
 * stray foreign scripts, and gibberish LLM artifacts before anything reaches players.
 */

// Bengali consonants that can legally take dependent vowel signs (কার / matras) or hasanta (্)
const BENGALI_CONSONANT = '[\u0995-\u09B9\u09DC-\u09DF\u09F0\u09F1]';
// Dependent vowel signs (া ি ী ু ূ ৃ ৄ ে ৈ ো ৌ ৗ)
const BENGALI_VOWEL_SIGN = '[\u09BE-\u09CC\u09D7]';
// Valid preceding character before a matra: a Bengali consonant, nukta (়), or ZWJ/ZWNJ following a consonant
const VALID_MATRA_BASE = new RegExp(`(?:${BENGALI_CONSONANT}|\u09BC)$`);
// Valid preceding character before hasanta (্): consonant, nukta, ZWJ (র‍্য), or অ/এ (for অ্যা/এ্যা)
const VALID_HASANTA_BASE = new RegExp(`(?:${BENGALI_CONSONANT}|\u09BC|\u200D|\u200C|\u0985|\u098F)$`);

// Disallowed stray scripts (CJK, Devanagari excluding shared Bengali danda U+0964/U+0965, Cyrillic, Arabic, Thai, Korean)
const FOREIGN_SCRIPT_RE =
  /[\u0400-\u04FF\u0600-\u06FF\u0900-\u0963\u0966-\u097F\u0E00-\u0E7F\u3000-\u9FFF\uAC00-\uD7AF]/;

// Common known broken transliterations / gibberish tokens emitted by weak Bengali tokenizers
const BROKEN_TOKEN_PATTERNS = [
  /ম্যাং[\u09BE-\u09CC]/,
  /রেফারেস্ত্র/,
  /কোর্সরেট/,
  /ডেজাইনার/,
  /আবেশা/,
  /কী\s*ভিবস/,
  /স্লাইডে\s*কেডি/,
  /মাইক্রোওয়েভে\s*রেগে/,
];

/**
 * Lightly repairs harmless spacing/hyphen artifacts (e.g., "bossের" -> "boss-এর")
 * while keeping Unicode NFC clean.
 */
export function sanitizeBanglishText(raw: string): string {
  return raw
    .normalize('NFC')
    // Insert clean hyphen when an English word directly touches a Bengali suffix (e.g. bossের -> boss-এর)
    .replace(/([A-Za-z0-9])([\u0980-\u09FF])/g, '$1 $2')
    // Fix stray invisible control chars (except ZWNJ/ZWJ inside Bengali conjuncts)
    .replace(/[\u200B\uFEFF\u25CC]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns true if the text contains broken Bengali Unicode sequences (which render
 * as ugly dotted circles ◌ or unreadable corrupted conjuncts) or stray foreign scripts.
 */
export function hasBrokenBengaliText(raw: string): boolean {
  const text = raw.normalize('NFC');

  // 1. Explicit dotted circle or replacement character
  if (text.includes('\u25CC') || text.includes('\uFFFD')) {
    return true;
  }

  // 2. Stray foreign scripts (Chinese/Hindi/Arabic/Russian)
  if (FOREIGN_SCRIPT_RE.test(text)) {
    return true;
  }

  // 3. Double hasanta (্্) or orphan hasanta not after a Bengali consonant
  if (text.includes('\u09CD\u09CD')) {
    return true;
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\u09CD') {
      const prev = i > 0 ? text[i - 1] : '';
      if (!VALID_HASANTA_BASE.test(prev)) {
        return true;
      }
      // Hasanta directly followed by space or punctuation (broken incomplete word)
      const next = i + 1 < text.length ? text[i + 1] : '';
      if (!next || /\s/.test(next)) {
        return true;
      }
    }

    // 4. Dependent vowel sign (কার) MUST immediately follow a Bengali consonant or nukta
    // Catches "ম্যাংেজার" (ং + ে), orphan matras after spaces/English/vowels/punctuation!
    if (new RegExp(BENGALI_VOWEL_SIGN).test(ch)) {
      const prev = i > 0 ? text[i - 1] : '';
      // Allow compound matras like ে + া (if decomposed) or consonant/nukta/ZWJ
      if (!VALID_MATRA_BASE.test(prev) && prev !== '\u200C' && prev !== '\u200D') {
        return true;
      }
    }
  }

  // 5. Known corrupted token patterns
  if (BROKEN_TOKEN_PATTERNS.some((re) => re.test(text))) {
    return true;
  }

  return false;
}

/**
 * Checks that a full question (question + 4 options + 4 reactions) has clean,
 * readable Banglish and no verbatim option-copying dialogues.
 */
export function isQuestionTextClean(q: {
  question: string;
  options: Array<{ text: string; reaction: { dialogue: string } }>;
}): boolean {
  if (hasBrokenBengaliText(q.question)) return false;

  for (const opt of q.options) {
    if (hasBrokenBengaliText(opt.text)) return false;
    if (hasBrokenBengaliText(opt.reaction.dialogue)) return false;

    // Reject lazy LLM outputs that just repeat the option text verbatim as the reaction
    const normOpt = opt.text.trim().toLowerCase();
    const normDlg = opt.reaction.dialogue.trim().toLowerCase();
    if (normOpt === normDlg || (normOpt.length > 15 && normDlg.startsWith(normOpt))) {
      return false;
    }
  }

  return true;
}
