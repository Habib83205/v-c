# V&C.exe — *Talent installed. Opportunity pending.*

An AI-powered interactive **Banglish** satirical quiz game inspired by graphic designers working in creative agencies in Bangladesh.

---

## Download & Play (Windows `.exe`)

Download the standalone portable **`V&C.exe`** directly from the [**Releases**](../../releases) page and double-click to play — no terminal or Node.js installation required!

- Works completely out of the box with a **64-question curated Dhaka Creative Agency Banglish roast bank**, **48 character sprites**, and **20 comedy sound effects**.
- **Optional Live AI Mode:** Copy `.env.example` to `.env` right next to `V&C.exe` and add your free-tier GroqCloud API key (`GROQ_API_KEY`) to unlock real-time AI-generated Banglish questions.

---

## Highlights

- **Redesigned Comic Ensemble Welcome Banner** — All 4 agency leaders (`বড় সাহেব`, `ছোট সাহেব`, `মেজো সাহেব`, `কচি সাহেব`) in a vibrant comic hero poster with interactive click-to-roast quips and SFX.
- **4 Expressive Agency Leaders × 12 Poses (48 Transparent PNG Sprites)** — `laughing`, `sarcastic_smirk`, `shocked`, `funny_angry`, `facepalm`, `thinking`, `sipping_tea`, `clapping_sarcastic`, `mic_drop_cool`, `evil_plotting`, `checking_watch`, and `celebrating_hype`, powered by Framer Motion micro-animations and zero consecutive character repeats.
- **20 Real Comedy Sound Effects + Optional BGM** — Loud meme laugh (`haha.mp3`), Vine Boom, awkward crickets, cartoon slap, Ga Pa Da, sad drama, crowd cheer, boing, and more—with independent SFX and BGM mute toggles.
- **3-Step Funny Onboarding & Personalized Profile** — Upload a personal avatar photo (auto-cropped and saved locally in `localStorage`) or pick from 8 custom designer icons, choose your agency designation & survival perk, and export/import your save JSON.
- **Levels 1–999 + 100 Unique Milestone Badges** — Earn XP every question and unlock a unique roast badge every 10 levels (Lv. 10, 20, … 990 + Lv. 999) to equip on your studio pass.
- **Live AI Satire Engine (Free-Tier Safe)** — Uses GroqCloud (`qwen/qwen3.8-27b` primary + `openai/gpt-oss-120b` / `openai/gpt-oss-20b` fallbacks) with a strict Bengali Unicode validator (`bengaliGuard`), `AI_FREE_ONLY=true` guard, deduplication, and seamless fallback to 64 curated agency questions.
- **Shareable Achievement Cards** — Copy formatted Banglish results or download a crisp `1200×630` PNG achievement card.

---

## Project Structure

```text
vnc/
├── charecters/                 # Original source sprite sheets (preserved untouched)
├── desktop/                    # Electron main process & Windows icon for V&C.exe
├── shared/
│   └── types.ts                # Shared TypeScript contracts (questions, expressions, profiles)
├── server/
│   ├── src/
│   │   ├── ai/                 # Prompts, Bengali Unicode guard, Zod schemas, provider client
│   │   ├── data/               # 64-question curated agency Banglish fallback bank & achievements
│   │   ├── routes/             # Express API routes with rate limiting & input validation
│   │   ├── services/           # Game orchestration, Banglish deduplicator, rolling history cache
│   │   ├── config.ts           # Secure env config & AI_FREE_ONLY policy guard
│   │   └── index.ts            # Express app + production static asset server
│   └── tests/
│       └── game.test.ts        # Unit & full HTTP integration tests
├── client/
│   ├── public/assets/          # 48 character PNGs, 20 comedy MP3 SFX, hero banner
│   └── src/
│       ├── components/         # TopBar, CharacterStage, SatireStamp, ProfileAvatar, MilestoneBadge, TermsFooter
│       ├── data/               # Extensible character roster & agency T&C clauses
│       ├── screens/            # WelcomeScreen, OnboardingScreen, ProfileScreen, QuestionScreen, ReactionScreen, ResultScreen
│       ├── services/           # Backend API client + offline browser fallback
│       └── utils/              # Real MP3 comedy SFX engine, Level 1-999 progression, localStorage profile, share card renderer
├── .env.example                # Safe environment template (no real API keys)
└── package.json                # Workspace & Electron build scripts
```

---

## Quick Start (Developer Setup)

### 1. Install Dependencies

Requires **Node.js 20+**.

```bash
npm install
```

### 2. Configure Environment (Optional — Required Only for Live AI)

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Add your free-tier GroqCloud API key from [console.groq.com](https://console.groq.com):

```env
AI_PROVIDER=groq
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=qwen/qwen3.8-27b
AI_FALLBACK_MODELS=openai/gpt-oss-120b,openai/gpt-oss-20b
GROQ_API_KEY=your_real_groq_api_key
AI_FREE_ONLY=true
QUESTIONS_PER_SESSION=10
```

> **Security:** Never commit `.env` or embed real API keys in frontend code or distributed executables. All AI calls stay strictly in the backend.

### 3. Run in Development Mode

Starts both the Express backend (`http://localhost:3001`) and Vite frontend (`http://localhost:5173`):

```bash
npm run dev
```

### 4. Production Build, Tests & Windows `.exe` Packaging

```bash
# Typecheck + Build web app + Run automated tests
npm run typecheck
npm run build
npm test

# Launch as desktop app locally
npm run desktop:dev

# Package standalone portable Windows V&C.exe into release/V&C.exe
npm run build:exe
```

---

## Disclaimer

> V&C.exe is a fictional workplace satire created for entertainment. All dialogues, reactions, and scenarios are humorous fictional representations and do not reflect actual statements or verified actions of any individual.
