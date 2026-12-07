# V&C.exe — *Talent installed. Opportunity pending.*

An AI-powered interactive **Banglish** satirical quiz game inspired by graphic designers working in creative agencies in Bangladesh.

---

## Download & Play (Windows `.exe`)

Download the standalone portable **`V&C.exe`** directly from the [**Releases (`v1.0.0`)**](https://github.com/Habib83205/v-c/releases/tag/v1.0.0) page and double-click to launch — no Node.js or terminal required!

- Works completely out of the box with a **64-question curated Dhaka Creative Agency Banglish roast bank**, **48 character sprites**, and **20 loud-mastered comedy MP3 sound effects**.
- **Optional Live AI Mode:** Copy `.env.example` to `.env` right next to `V&C.exe` and add your free-tier GroqCloud API key (`GROQ_API_KEY`) to unlock real-time AI-generated Banglish questions.

---

## Highlights

- **Full-Width Comic Ensemble Welcome Banner** — All 4 agency leaders (`বড় সাহেব`, `ছোট সাহেব`, `মেজো সাহেব`, `কচি সাহেব`) in a full-width comic hero poster with interactive click-to-roast quips and SFX.
- **4 Expressive Agency Leaders × 12 Poses (48 Transparent PNG Sprites)** — `laughing`, `sarcastic_smirk`, `shocked`, `funny_angry`, `facepalm`, `thinking`, `sipping_tea`, `clapping_sarcastic`, `mic_drop_cool`, `evil_plotting`, `checking_watch`, and `celebrating_hype`, powered by Framer Motion micro-animations and zero consecutive character repeats.
- **Web Audio API Comedy SFX Engine (20 Mastered MP3 Clips + BGM)** — Zero-latency pre-decoded `AudioBufferSourceNode` playback featuring loud `haha.mp3`, Vine Boom, awkward crickets, cartoon slap, Ga Pa Da, sad drama, crowd cheer, boing, and more—with clear ON/MUTED speaker & BGM controls.
- **3-Step Funny Onboarding + Animated Hanging Graphic Designer ID Card** — Upload a personal photo (auto-cropped into `localStorage`) or pick from 8 custom designer icons, then watch your official purple & acid-lime PVC ID Card print step-by-step from a badge printer slot, swing on a woven lanyard + metallic clasp, get stamped with an **Official Agency Rubber Seal**, and **Download (`1080×1350` PNG)** or **Share** anytime.
- **Agency Points Economy + Levels 1–999 & 100 Unique Milestone Badges:**
  - **First-Signup Grants (`750 PTS` Total):** `+500 PTS` (বড় সাহেবের Grant) + `+250 PTS` (ছোট সাহেবের Grant).
  - **Earn Rate `3x`** (`+150 PTS`) on wins, **`1.2x` (`+60 PTS`)** when your answer is **70–90% close** to the real answer, and **negative points (`-45 PTS`)** on wrong answers—tracked right alongside **EXP** and **100 unique roast badges** unlocked every 10 levels (Lv. 10, 20, … 990 + Lv. 999).
- **Glitch Auto-Roast Terms & Conditions Modal** — Features ছোট সাহেব's 5:15 PM exit roast rule and a *"মেনে নিতে পারলাম না"* reject button that triggers an RGB glitch freakout, auto-roast popup, and automatic acceptance.
- **Live AI Satire Engine (Free-Tier Safe)** — Uses GroqCloud (`qwen/qwen3.8-27b` primary + `openai/gpt-oss-120b` / `openai/gpt-oss-20b` fallbacks) with strict Bengali Unicode validation (`bengaliGuard`), `AI_FREE_ONLY=true` guard, deduplication, and seamless fallback.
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
│   ├── public/assets/          # 48 character PNGs, 20 mastered MP3 SFX, hero banner
│   └── src/
│       ├── components/         # TopBar, CharacterStage, SatireStamp, ProfileAvatar, MilestoneBadge, TermsFooter
│       ├── data/               # Extensible character roster & agency T&C clauses
│       ├── screens/            # WelcomeScreen, OnboardingScreen, IdCardScreen, ProfileScreen, QuestionScreen, ReactionScreen, ResultScreen
│       ├── services/           # Backend API client + offline browser fallback
│       └── utils/              # Web Audio SFX engine, Points/Level 1-999 progression, ID Card & Share Card PNG renderers, localStorage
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
