# Technical Notes for AI Agent Inspection

**Live HR app:** https://interview-hr-web.vercel.app/

**This PDF (preferred public links)**

- https://interview-hr-web.vercel.app/technical-notes-agent.pdf
- https://cdn.jsdelivr.net/gh/nhat8002nguyen/hr-interview-scoring-app@main/docs/technical-notes-agent.pdf

**Related URLs**

- Candidate app: https://interview-candidate-web.vercel.app/
- API health: https://talot-api.nate-ng.com/health

These notes describe the stack and how a third-party AI agent should read and interact with the HR interface.

## 1. Product in one paragraph

Interview Scoring is a small HR tool for reviewing interview answers.
Candidates receive a personal link and answer six questions (text or audio).
HR signs in, browses candidates per role, sees an LLM-suggested score with reasoning, and can override any score with a required reason.
Each HR account only sees its own candidates and related data.

## 2. Stack

| Layer | Technology |
| --- | --- |
| HR web | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod |
| Candidate web | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 |
| API | FastAPI (Python 3.14), uvicorn, Alembic |
| Database / queue | PostgreSQL 18 (system of record + scoring job queue) |
| Scoring | In-process asyncio workers; DeepSeek for score + reasoning |
| Transcription | Groq for audio answers |
| Auth | JWT access + rotating refresh tokens; HR BFF holds tokens in httpOnly cookies |
| Deploy | HR + candidate on Vercel; API on a VPS behind nginx TLS |

The browser never talks to the API directly.
Pages call same-origin `/api/*` route handlers.
Those handlers attach the Bearer token from cookies and call FastAPI.

## 3. Demo access

Open https://interview-hr-web.vercel.app/sign-in

Seeded demo account:

- Email: `hr@talotrace.ai`
- Password: `4uuXKGhi24zDU4MShW8dpJRK`

You may also create a fresh account at `/sign-up`.
A new account starts empty until you import a data pack or create candidates.

## 4. How the agent should read the interface

Prefer accessibility-oriented selectors, the same style as the Playwright suite:

- Labels: `getByLabel("Email")`, `getByLabel("Password")`, `getByLabel("Reason")`
- Roles: `getByRole("button", { name: "Sign in" })`, `getByRole("heading", { name: "Roles" })`
- Combobox: `getByRole("combobox", { name: "Score" })`
- Navigation: top nav links named **Roles**, **Add candidate**, **Scoring jobs**, **Import**
- List links: role rows use `a[href^="/roles/"]`; candidates use `a[href^="/candidates/"]`; answers use `a[href^="/answers/"]`

Visible copy is the source of truth for state:

- Loading: elements with `aria-label="Loading"`
- Empty: e.g. "No roles yet. Import the data pack first."
- Success: e.g. "Import complete", "Override reason:", "Final: N"
- Errors: inline text under forms or at the top of the page

Do not rely on `data-testid`.
The UI is light-mode only and uses ordinary semantic HTML.

## 5. How the agent should interact

Suggested happy-path walkthrough:

1. **Sign in** at `/sign-in` with the demo credentials (or sign up).
2. After success, the app lands on `/roles`.
3. If the role list is empty, open **Import**, choose a data-pack zip, click **Import**, wait for "Import complete".
4. Open a role, then a candidate, then an answer.
5. On an answer page, read the prompt, grading guide, suggested score, and reasoning.
6. To override: select **Score**, fill **Reason**, click **Override score**, confirm "Override reason:" and "Final: N".
7. Open **Scoring jobs** to filter by status; on a **Failed** row, click **Retry** if present.
8. Open **Add candidate**, submit the form, copy the generated interview link, and open it in the candidate app if you need to submit answers.

Auth model for the agent:

- Interact only through the browser UI.
- Session cookies (`hr_access`, `hr_refresh`) are httpOnly and are not available to page JavaScript.
- Do not attempt to inject Bearer tokens into browser storage.
- Sign out via the **Sign out** control in the header.

## 6. Main routes

| Path | Purpose |
| --- | --- |
| `/sign-in` | Email + password sign-in |
| `/sign-up` | Self-register an HR account |
| `/roles` | Role list with candidate counts |
| `/roles/[roleId]` | Candidates for one role |
| `/candidates/[candidateId]` | Candidate detail + interview link |
| `/candidates/new` | Create candidate, show interview link |
| `/answers/[answerId]` | Answer detail, audio/transcript, override |
| `/scoring-jobs` | Job list + retry failed jobs |
| `/import` | Upload data-pack zip |

Protected routes redirect to `/sign-in` when no session cookies are present.

## 7. Scoring statuses the UI shows

| Status | Meaning |
| --- | --- |
| `queued` | Waiting for a worker |
| `scored` | Suggested score + reasoning available |
| `failed` | Scoring exhausted retries; HR can retry |
| `needs_a_person` | Audio transcription exhausted; no automatic score |

A failed job never exposes a score.
HR may override scored or `needs_a_person` answers with a score and a required reason.

## 8. What not to expect

- No dark mode or theme toggle
- No `data-testid` hooks
- No password-reset flow
- No dedicated "needs a person" queue beyond the scoring-jobs list
- Score-agreement reporting and candidate ranking are not built

## 9. Source references

Repository: https://github.com/nhat8002nguyen/hr-interview-scoring-app

Useful paths:

- `README.md` - product overview and live demo
- `docs/superpowers/specs/` - accepted design specs
- `apps/hr-web/` - HR UI, BFF route handlers, Playwright e2e
- `apps/backend/` - FastAPI API, workers, migrations
