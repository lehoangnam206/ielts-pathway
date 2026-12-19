# IELTS Pathway 🎓

All-in-one IELTS preparation platform for Vietnamese students (Band 4.0 → 8.0+): computer-delivered Reading & Listening rooms, an AI Writing Lab, a full AI Speaking simulator and spaced-repetition vocabulary — with English test material and Vietnamese explanations.

**Stack:** Next.js 14 (App Router, strict TypeScript) · Tailwind CSS + shadcn/ui-style components (Radix) · Lucide · Recharts · Prisma (SQLite by default, PostgreSQL-ready) · OpenAI-compatible SDK with Structured Outputs · Web Speech API + MediaRecorder.

---

## 1. Quick start

Requirements: **Node.js 18.17+** (20 LTS recommended). Chrome or Edge gives the best Speaking experience (live transcription).

```bash
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
# fill DATABASE_URL and DATABASE_URL_UNPOOLED (PostgreSQL / Neon), see section 3
npx prisma db push            # creates the tables
npx prisma db seed            # loads the demo student, decks, tests and a graded sample essay
npm run dev                   # http://localhost:3000
```

Sign in with the demo account **demo@ieltspathway.vn** (or **0900000001**) / **Demo1234**, or register a new one at `/register`.

No API key is required to try it. Without `API_KEY` the app runs in **AI Demo Mode**: Writing and Speaking are scored by a built-in rule-based grader (clearly labelled as an estimate).

To reset all data: `npm run db:reset` (the seed refuses to run once real students have registered, unless `SEED_FORCE=true`).

## 2. Enabling real AI grading

Edit `.env`:

| Provider | `BASE_URL` | `AI_MODEL` example |
|---|---|---|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini`, `gpt-4o` |
| Google Gemini (recommended) | `https://generativelanguage.googleapis.com/v1beta/openai/` | `gemini-2.5-flash` |
| Ollama (local) | `http://localhost:11434/v1` | `llama3.1` |

Set `API_KEY` (any non-empty string for Ollama). Grading first uses Structured Outputs (`response_format: json_schema`, strict). If a provider rejects that, the app automatically retries in JSON mode and validates the answer with zod; you can force JSON mode with `AI_STRUCTURED_OUTPUTS="false"`. If the AI call fails for any reason, the student still gets a Demo Mode result with a notice explaining why.

**Speaking pronunciation** is scored from the recordings themselves: the browser converts each answer to 16 kHz WAV and `POST /api/speaking/pronunciation` sends it to an audio-capable model (Gemini). The Part 2 long turn and up to 3 other answers are assessed; the result becomes the 4th criterion (Pronunciation) and the overall band uses all four. Set `AI_AUDIO_MODEL` to use a different model for audio than for text. Without an API key, Speaking is graded on the 3 text criteria only.

## 2b. Accounts & password reset

- Students register with **name, email, phone number (Vietnamese mobile) and password** (≥ 8 characters, letters + digits). They sign in with either email or phone.
- Passwords are hashed with scrypt; sessions are random tokens in an httpOnly cookie (30 days), stored as SHA-256 in the `Session` table. `src/middleware.ts` redirects signed-out visitors to `/login`, and every page/API route re-checks the session in the database.
- **Forgot password** (`/forgot-password`): the student types their email or phone; a 6-digit code is sent to that address by email (SMTP) or SMS (eSMS.vn or Twilio). Codes expire after 10 minutes, allow 5 attempts, can be re-sent after 60 s, and a reset signs out every other device. Responses do not reveal whether an account exists.
- Configure delivery in `.env` (see `.env.example`). In development an unconfigured channel prints the code in the server terminal.
- Login, register and reset are rate-limited per IP/account (in-memory; use Redis/Upstash if you run many server instances).

## 2c. THPT (Vietnamese national exam) practice

`/thpt` lists English tests in the format used since 2025 (Chương trình GDPT 2018): 40 multiple-choice questions, 50 minutes, 0.25 points each — notice/advert cloze (1–6), leaflet cloze (7–12), arrangement (13–17), sentence completion (18–22), two reading passages (23–30, 31–40). Tests are stored with `skill = "THPT"`, use the multi-passage reading room, are scored out of 10 and are kept out of the IELTS band estimate. The tests are written for this app in the official format (not copies of official papers); add more in `prisma/seed-data/thpt.ts` — the seed checks that every test has 40 questions and every evidence quote exists in its passage.

## 3. Database and deploying to Vercel

The app uses **PostgreSQL**; [Neon](https://neon.tech) works well and has a free tier. The schema only uses portable column types, so SQLite also works for offline work (set `provider = "sqlite"`, remove `directUrl`, `DATABASE_URL="file:./dev.db"`).

**Deploy (Vercel + Neon):**

1. Vercel → **Add New… → Project** → import the GitHub repository. Framework: Next.js (detected).
2. Before or after the first deploy: project → **Storage → Create Database → Neon (Postgres)** → connect it to the project (all environments). This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Project → **Settings → Environment Variables**: add `API_KEY`, `BASE_URL`, `AI_MODEL` (and optionally `AI_AUDIO_MODEL`, `AUTH_DEV_CODES`, SMTP/SMS settings) from `.env.example`.
4. **Deployments → Redeploy.** The `vercel-build` script runs `prisma db push` (creates/updates tables; it stops instead of dropping data), seeds the demo content **only if the database has no tests yet**, then builds.

Every push to `main` deploys again automatically. Notes for serverless hosting: speaking recordings are not stored server-side (the read-only filesystem makes `/api/uploads/audio` answer 503; recordings stay playable in the browser session and pronunciation scoring does not need them), and the auth rate limiter is per instance.

## 4. What's inside

| Route | Module |
|---|---|
| `/` | Dashboard — band ring (current vs target), streak, daily minutes vs goal, 7-day chart, 4-skill radar + bars, auto-ticking "Today's Study Plan", recent tests with *Review mistakes* links, goal settings |
| `/vocabulary` | Deck hub with category filters (Academic Word List, Environment, Technology, Education, Health) |
| `/vocabulary/[deck]` · `/vocabulary/all` | SM-2 flashcards (3D flip, TTS, IPA, collocations, Vietnamese meaning; *Again / Hard / Good / Easy* with live interval previews), Quick Quiz (context fill-in), word list |
| `/practice` | Practice library with best band per test |
| `/practice/reading/[id]` | 50/50 split screen, yellow/green highlighter, flags, bottom navigator, countdown with auto-submit, band conversion, review mode that highlights the exact evidence in the passage with EN/VI explanations |
| `/practice/listening/[id]` | Sticky player (play/pause, ±10 s, scrubber, 0.75×/1×/1.25×), form completion + MCQ, review mode with click-to-seek synchronised transcript and keyword highlights |
| `/practice/writing/[id]` | Task 1 chart / Task 2 prompt + distraction-free editor, colour-coded word counter, timer, autosaved drafts, AI examiner feedback (4 criteria, inline corrections, vocabulary upgrades, Band 8 rewrite) |
| `/login` · `/register` · `/forgot-password` | Sign in with email or phone, sign up, reset password with a 6-digit code (email/SMS) |
| `/thpt` · `/thpt/[id]` | THPT English practice tests (40 questions, score /10) in the multi-passage exam room |
| `/practice/speaking` | Part 1 interview with examiner TTS, Part 2 cue card with 1-min prep + notes and auto-stopping 2-min long turn, Part 3 discussion; MediaRecorder + live SpeechRecognition with typing fallback; fluency metrics (wpm, fillers), phrasing upgrades, Vietnamese tips, Band 8 sample answer |

**AI Tutor chatbot:** a floating "Hỏi AI Tutor" button on every page (hidden inside test rooms) answers questions about English and IELTS. Every Writing/Speaking result has an *Hỏi AI Tutor về bài này* button that opens the chat with that evaluation as context. Conversations are kept in the browser (localStorage).

**Keyboard shortcuts:** flashcards — `Space` flip, `1–4` rate, `S` pronounce · quiz — `1–4` answer, `Enter` next · tests — `Alt + ← / →` previous/next question.

### API routes

| Method & path | Purpose |
|---|---|
| `POST /api/auth/register` · `login` · `logout` | Accounts and sessions |
| `POST /api/auth/forgot` · `POST /api/auth/reset` | Send a reset code · verify it and set a new password |
| `POST /api/speaking/pronunciation` | Pronunciation score for one recorded answer (WAV), from the audio |
| `POST /api/vocab/review` | Apply one SM-2 review (`again`/`hard`/`good`/`easy`) |
| `POST /api/tests/[id]/submit` | Server-side grading of Reading/Listening answers → band |
| `POST /api/grade-writing` | AI (or demo) Writing evaluation, stored as `UserAttempt` + `AiEvaluation` |
| `POST /api/grade-speaking` | AI (or demo) Speaking evaluation from transcripts + metrics |
| `POST /api/chat` | AI English/IELTS tutor chat, streamed as plain text; optional `evaluationId` lets it discuss a graded Writing/Speaking attempt (demo mode answers common FAQs) |
| `POST /api/activity/heartbeat` | Counts active study minutes (visible tab + recent interaction) and advances the streak |
| `GET/PATCH /api/user` | Read / update target band, daily goal and name |
| `POST /api/uploads/audio` · `GET /api/uploads/audio/[file]` | Store and stream speaking recordings (local `./uploads`; degrades gracefully on read-only hosts) |

### Project layout

```
prisma/
  schema.prisma          data model (User, DailyActivity, VocabDeck, Flashcard, UserCardProgress,
                         MockTest, TestSection, Question, UserAttempt, AiEvaluation)
  seed.ts                seeds everything and validates every evidence quote against its passage
  seed-data/             vocabulary, reading, listening, writing (incl. pre-graded essay), speaking
public/charts/           Task 1 bar chart (SVG)
src/app/                 pages + API route handlers
src/components/ui/       shadcn/ui-style primitives (button, card, badge, dialog, tabs, …)
src/components/…         dashboard, vocabulary, test rooms, feedback views
src/hooks/               countdown, audio engine, recorder, speech recognition/synthesis, heartbeat
src/lib/                 prisma client, SM-2, scoring tables, AI client/prompts/schemas, demo grader
```

## 5. Notes

- **Listening audio:** the seeded section has no recording, so the player narrates the timestamped transcript with your browser's voices (a different voice per speaker). To use a real recording, put an MP3 in `public/audio/`, set the section's `audioUrl` (e.g. `/audio/section1.mp3`) and update the transcript timestamps. If the file fails to load, the player falls back to narration automatically.
- **Band estimates:** practice sets shorter than 40 questions are scaled to a 40-question equivalent before applying the IELTS conversion table, so they are estimates. Speaking pronunciation is not scored (text transcripts only).
- **Speech recognition** in Chrome uses Google's online service; if it is unavailable the simulator switches to typing mode and recordings are still captured when the microphone is allowed.
