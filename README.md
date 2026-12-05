# Scale

**Learning should adapt to you.** Scale is an inclusive learning web app that presents the *same academic content* through three profile-driven experiences: focus-first (ADHD), reading-first (Dyslexia) and structure-first (Autism).

Built for the Project Scale brief: one web app, one codebase, three personalised experiences — never three separate apps.

---

## Demo accounts

All demo accounts use the same seeded chapter, **Human Digestive System** (6 learning units, illustrations, quick checks and a practice quiz), so the three experiences can be compared directly.

| Profile | Email | Password |
| --- | --- | --- |
| ADHD (focus-first) | `adhd@scale.demo` | `scale1234` |
| Dyslexia (reading-first) | `dyslexia@scale.demo` | `scale1234` |
| Autism (structure-first) | `autism@scale.demo` | `scale1234` |

New accounts can be created from the landing page with any email and password (8+ characters).

---

## Quick start

### 1. Backend (FastAPI, port 8010)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8010
```

The SQLite database (`backend/scale.db`) is created and seeded automatically on first start. Delete it and restart the backend to reset the demo to a clean state.

> Port **8010** is used because port 8000 was already occupied on this machine. Change the port in the backend command and in `frontend/vite.config.ts` if you prefer another.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5174`. Vite proxies `/api` and `/static` to `http://127.0.0.1:8010`, so no frontend environment variables are required. Port **5174** is fixed in `frontend/vite.config.ts` because port 5173 may be occupied by another local project.

Production build:

```bash
cd frontend
npm run build
npm run preview
```

### 3. Add a Gemini key (optional)

Everything works without an API key using the deterministic heuristic engine. To enable Gemini:

```bash
# backend/.env
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Restart the backend. The key never reaches the browser; all AI calls run server-side. If a Gemini call fails or returns invalid data, the backend falls back to the heuristic engine automatically.

### 4. Add a natural read-aloud voice (optional)

Read aloud works with the browser's built-in speech engine. To use the warmer Sarvam voice:

```bash
# backend/.env
SARVAM_API_KEY=your-key-here
SARVAM_TTS_MODEL=bulbul:v4-flash
SARVAM_TTS_SPEAKER=simran_en_customer
```

The backend proxies synthesis and caches each paragraph under `backend/.tts-cache`, so the key stays server-side and repeated demo paragraphs are not re-billed. If Sarvam is unavailable, the workspace quietly falls back to the browser voice; audio still only starts when the learner presses play.

---

## What to try

### ADHD — focus-first
1. Sign in with `adhd@scale.demo`.
2. The dashboard leads with **Continue learning**, today's tasks and a focus session.
3. Open a unit → start a 10/15/20/25-minute focus timer.
4. Pause, resume, restart or end at any time. Time is timestamp-based and survives navigation/refresh.
5. Use **Focus mode** for a distraction-free workspace. Breaks are offered, never forced.

### Dyslexia — reading-first
1. Sign in with `dyslexia@scale.demo`.
2. The dashboard promotes **read aloud**, reading preferences and revision suggestions.
3. Open a unit → press play to hear the material with word highlighting where the browser supports it.
4. Adjust speed, previous/replay/next paragraph, text size, typeface (Atkinson Hyperlegible by default), line spacing, paragraph spacing and page theme.
5. Turn on the **reading ruler** and move the pointer over the text.
6. Use **Simplify** for a plain-language version; the original text stays in place.

### Autism — structure-first
1. Sign in with `autism@scale.demo`.
2. The dashboard shows a predictable schedule, upcoming activities and sensory controls.
3. Open a unit → the **lesson preview**, **explicit "What to do now" instructions** and a **roadmap** are always visible in the same positions.
4. Reduce motion is on by default; low-stimulation visuals and optional sounds are one toggle away.

### Cross-profile
- Change profile in **Settings → Learning profile**. Progress and material are preserved; the dashboard and workspace layout change.
- Check another demo account in a private window to compare the three experiences side by side.

---

## Features

- **Profile-driven dashboard** with different widget priorities per profile.
- **Document ingestion** for PDF, DOCX, TXT and Markdown (up to 25 MB), with clear errors for scanned/image-only PDFs.
- **AI content breakdown** into learning units, with a heuristic fallback that preserves source text.
- **Learning workspace** with reading typography, reading ruler, synchronised read-aloud (natural voice with paragraph highlighting, or browser voice with word-level highlighting), two real topic images per unit with full attribution, quick checks and progress saving.
- **Focus sessions** with server-persisted timestamps, pause/resume/restart/end, optional breaks and a floating timer.
- **Practice quizzes** (multiple choice, true/false, fill-in-the-blank) with explanations, saved attempts and revision suggestions.
- **AI learning assistant** grounded in the current unit, with suggested prompts and source references.
- **AI text tools**: simplify, summarise, explain clearly and give an example.
- **Progress page** built only from the user's real activity: completed units, focus time, quiz attempts, accuracy, revision concepts and an activity timeline.
- **Accessibility**: reduce motion, four themes (light, warm cream, dark, high contrast), reading ruler, text size/typeface/spacing controls, keyboard focus styles, semantic labels and ARIA states.
- **Security**: JWT auth, PBKDF2 password hashing, per-user authorization on every document/unit/session/quiz resource, server-side AI keys.

---

## Architecture

```
Scale/
├── backend/
│   ├── app/
│   │   ├── main.py              FastAPI app, CORS, static assets
│   │   ├── config.py            env loading, paths, JWT/Gemini config
│   │   ├── models.py            SQLAlchemy models
│   │   ├── schemas.py           Pydantic request validation
│   │   ├── serializers.py       API payload shapes + profile defaults
│   │   ├── auth.py              PBKDF2 hashing, JWT issue/verify
│   │   ├── seed.py              demo users + Human Digestive System chapter
│   │   ├── content_bank.py      curated unit content and quiz bank
│   │   ├── routers/             auth, prefs, documents, content, focus, quiz, assistant, actions, progress, tts
│   │   └── services/            extraction, AI/heuristic engine, Commons image lookup, Sarvam speech
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── features/            landing, auth, app shell, dashboard, library, workspace, quiz, progress, settings
    │   ├── components/          UI primitives, logo, toasts, three.js hero
    │   ├── hooks/               read-aloud (natural voice + Web Speech fallback)
    │   ├── lib/                 API client, content parser, profile metadata, formatting
    │   ├── state/               auth, focus and UI stores
    │   └── index.css            design tokens, themes, reading styles, motion rules
    └── vite.config.ts
```

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, React Router, GSAP + ScrollTrigger (landing only), three.js / React Three Fiber (landing hero).
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite (swap `DATABASE_URL` for Postgres), PyJWT, passlib PBKDF2, PyMuPDF, python-docx.
- **Static images** are served from `/static/images/...`; Vite proxies them in development.

### Motion policy
GSAP and the 3D hero are confined to the marketing landing page. In-app motion is limited to 150–250 ms transitions. The **Reduce motion** setting (and the OS `prefers-reduced-motion` preference) disables decorative animation everywhere. The 3D hero also falls back to a static illustration when WebGL is unavailable.

---

## Data and privacy

- All content, progress, quiz attempts, focus sessions and preferences are scoped to the authenticated user.
- Dashboard and progress statistics are computed from recorded activity; nothing is fabricated or estimated.
- Profile selection is presented as a learning preference, never a diagnosis.
- AI output is validated before use; if validation fails, deterministic output is used instead.
- The Gemini and Sarvam keys are read from `backend/.env` on the server only.

---

## Image credits

Every learning unit shows two real topic images downloaded from **Wikimedia Commons** into `backend/app/static/images/topics`. The images include public-domain teaching diagrams and CC BY / CC BY-SA photographs and illustrations. Each card in the app shows the author, licence and a link to the original Commons file, and the enlarged view repeats that attribution. Uploaded documents get two Commons images matched to the document topic at upload time; the result is cached locally so the lesson still works offline.

## Notes and deliberate cuts

- SQLite keeps the demo zero-setup; production would use Postgres via `DATABASE_URL`.
- Password reset is a local demo flow (no email delivery); there is no SMTP configuration.
- Browser speech synthesis quality depends on installed system voices. Word-level highlighting depends on the browser emitting `onboundary` events. When a Sarvam key is configured, read aloud uses that voice first and highlights the active paragraph; if it is unavailable, the browser voice is used automatically.
- Topic images are real photographs and diagrams from Wikimedia Commons, downloaded into `backend/app/static/images/topics` and shown with author, licence and source links. Uploaded documents get two Commons images fetched at upload time and cached; if the lookup fails, no image is shown rather than a broken placeholder. There is no OCR.
- No gamified streak or leaderboard statistics are invented. The progress page reports only completed units, recorded focus time and real quiz results.
- The 3D hero is decorative and marked `aria-hidden`; it is not required to use the product.
