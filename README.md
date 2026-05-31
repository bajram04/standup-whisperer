# Standup Whisperer

> Transform messy, chaotic work notes into polished standup updates using AI.

Standup Whisperer is a full-stack web application built for developers and teams who want to spend less time formatting their daily standups and more time doing actual work. Paste raw, unstructured notes — abbreviations, fragments, stream-of-consciousness thoughts — and receive a clean Yesterday / Today / Blockers update in seconds, complete with an executive manager summary, AI-driven insights, and confidence indicators for every extracted item.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Running Locally](#running-locally)
- [Environment Variables](#environment-variables)
- [Prompt Engineering Journey](#prompt-engineering-journey)
- [Why the Advanced Features Were Added](#why-the-advanced-features-were-added)
- [Future Improvements](#future-improvements)

---

## Project Overview

Daily standups are a small but real friction point for engineering teams. Most developers don't write notes in standup format — they jot fragments, mix past and future work, and rarely think to label blockers explicitly. Standup Whisperer bridges that gap using a language model with a carefully engineered prompt that understands intent, not just keywords.

The application is built contract-first: an OpenAPI spec defines every endpoint, and typed React Query hooks and Zod validation schemas are generated automatically from it. The frontend never makes a raw `fetch` call — every request is validated and typed end-to-end.

---

## Features

### Core
- **Standup Generation** — Paste any free-form notes and receive a structured Yesterday / Today / Blockers standup
- **Works on messy input** — Handles abbreviations, missing context, bullet points, stream-of-consciousness prose, and mixed tenses
- **Graceful empty states** — "Blockers: None" is displayed automatically when no blockers are detected

### Intelligent Extras
- **Implicit Blocker Detection** — Identifies blockers that were never labelled as such: waiting for approval, environment down, dependency on another team, access requests, and more
- **Confidence Indicators** — Every standup item is tagged High / Medium / Low based on how clearly it was stated in the original notes, so users know when the AI is making an assumption
- **Manager Summary** — A 1-2 sentence executive-style summary generated alongside the standup, ready to paste into a Slack message or email
- **AI Insights Panel** — Three actionable outputs: Main Focus Area, Potential Risks, and Suggested Next Priority

### UX
- **Load Example** — Four realistic messy-note scenarios to test the application immediately
- **One-click Copy** — Copy the full standup or the manager summary independently, with visual "Copied!" confirmation
- **Character limit guard** — Live counter with amber/red warning before notes get long enough to affect output quality
- **Accessible** — Proper `<label>` associations, ARIA live regions for results, `aria-label` on icon-only buttons, decorative elements marked `aria-hidden`
- **Responsive** — Two-column layout on desktop collapses to a single-column stack on mobile

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TailwindCSS v4, shadcn/ui |
| Backend | Node.js 24, Express 5 |
| AI | Google Gemini 2.5 Flash (`@google/genai`) |
| Validation | Zod v4, drizzle-zod |
| API Contract | OpenAPI 3.1, Orval (codegen) |
| Type Safety | TypeScript 5.9, end-to-end generated types |
| Package Manager | pnpm workspaces (monorepo) |

---

## Installation

**Prerequisites:** Node.js 20+, pnpm 9+

```bash
# Clone the repository
git clone <your-repo-url>
cd standup-whisperer

# Install all workspace dependencies
pnpm install
```

### Generate API types (required after cloning)

The React Query hooks and Zod schemas are generated from the OpenAPI spec and are not committed to the repository:

```bash
pnpm --filter @workspace/api-spec run codegen
```

---

## Running Locally

The project runs two services. Open two terminal windows:

```bash
# Terminal 1 — API server (port 8080)
pnpm --filter @workspace/api-server run dev

# Terminal 2 — Frontend (port 25035)
pnpm --filter @workspace/standup-whisperer run dev
```

Then open [http://localhost:25035](http://localhost:25035) in your browser.

> **Note:** The frontend proxies API calls through the shared reverse proxy on port 80. If running behind the proxy (e.g. on Replit), both services are available at the same origin.

### Other useful commands

```bash
# Full typecheck across all packages
pnpm run typecheck

# Regenerate API hooks and Zod schemas after editing openapi.yaml
pnpm --filter @workspace/api-spec run codegen
```

---

## Environment Variables

Create a `.env` file in `artifacts/api-server/` or set the following in your environment:

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google AI Studio API key. Get one free at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — no billing required. |

The API key is read server-side only and never exposed to the browser.

---

## Prompt Engineering Journey

Prompt engineering was an iterative process. The final prompt is meaningfully different from the first attempt, and the differences explain most of what makes the application reliable.

### Initial Prompt (v1)

The first version was a simple instruction with no structure enforcement:

```
You are a helpful assistant. Take the following work notes and reformat them
into a standup update with Yesterday, Today, and Blockers sections.

Notes: {notes}
```

**Problems with this approach:**
- The model returned Markdown-formatted text, not structured data, making it impossible to render individual sections reliably
- "Blockers" was only populated when the word "blocker" appeared in the notes — implicit blockers like "waiting on design approval" were silently dropped
- Response shape was inconsistent: sometimes the model added preamble ("Sure! Here's your standup:"), sometimes it added extra sections
- No confidence signal — the application had no way to tell the user when the AI was guessing
- Tense interpretation was naive: the model often put everything under "Today" regardless of temporal cues

---

### Improved Prompt (v2 — currently in production)

```
You are a professional standup assistant that transforms messy, unstructured
work notes into clean standup updates.

Your job is to:
1. Extract what was worked on yesterday
2. Identify what is planned for today
3. Detect blockers even when not explicitly labeled (e.g., "waiting for
   approval", "can't access X", "blocked on Y", "need someone to review",
   "environment down", "dependency on another team")
4. Summarize for a manager in 1-2 sentences
5. Identify AI insights: main focus area, potential risks, and suggested
   next priority

For confidence levels:
- high: clearly stated fact
- medium: inferred from context with reasonable certainty
- low: uncertain interpretation or assumption

Return a JSON object with this exact structure:
{
  "yesterday": [{ "text": "...", "confidence": "high|medium|low" }],
  "today": [{ "text": "...", "confidence": "high|medium|low" }],
  "blockers": [{ "text": "...", "confidence": "high|medium|low" }],
  "managerSummary": "One or two sentence executive summary.",
  "insights": {
    "mainFocus": "The primary area of work",
    "potentialRisks": ["Risk 1", "Risk 2"],
    "suggestedNextPriority": "What to tackle next based on the notes"
  }
}

Rules:
- If no blockers exist, return an empty array for blockers
- Be intelligent about detecting implicit blockers
- If notes are incomplete, use low confidence and make reasonable inferences
- Keep items concise and professional
- Return ONLY valid JSON, no markdown fences or extra text
```

**Key improvements and why each matters:**

| Change | Why it matters |
|---|---|
| Explicit JSON schema in the prompt | The model has a concrete contract to conform to. Combined with `responseMimeType: "application/json"`, output is always parseable |
| Implicit blocker examples in the instruction | Giving the model concrete examples ("waiting for approval", "environment down") teaches it the pattern without requiring the word "blocker" in the notes |
| Confidence levels defined with clear criteria | "high = clearly stated fact" gives the model a framework to self-assess. Without the definitions, the model defaults to "high" for everything |
| Manager summary as a distinct field | Separating summary from standup items means the model treats them as different tasks — executive brevity vs. complete enumeration |
| `Return ONLY valid JSON` as the final rule | Placing this last makes it the most recently reinforced instruction, reducing the chance of markdown fences or preamble |
| Structured `insights` object | Asking for insights as a schema forces the model to reason about the notes analytically rather than just reformatting them |

---

## Why the Advanced Features Were Added

### Manager Summary
A standup is a peer-to-peer communication format — it assumes the reader has context. A manager reading across five standups needs something different: a single sentence that surfaces the critical status. The manager summary was added because the format that's useful in a team meeting is not the format that's useful in a Slack digest. By generating both in one call, the user doesn't need to re-summarise their own work.

### AI Insights
The standup format answers "what happened?" — it doesn't answer "should I be worried?" or "what should I do next?". Potential Risks and Suggested Next Priority surfaced blockers and bottlenecks that might not make it into the standup itself (e.g., a note like "search feature scope still undecided" may not become a formal blocker, but it is a real risk). Main Focus adds a quick orientation for the user to confirm the AI read the notes correctly before they share it.

### Blocker Detection
In practice, engineers don't write "BLOCKER: waiting for access." They write "can't move forward until Sarah adds me to the repo." The blocker detection feature was specifically designed around this reality — the prompt includes an explicit list of implicit blocker patterns so the model recognises intent rather than matching keywords. This was the single largest quality gap in the initial prompt.

---

## Future Improvements

- **Standup History** — Save the last 10 generated standups in `localStorage` so users can reference or re-copy previous days without regenerating
- **Team mode** — Allow multiple users to submit notes and generate a combined team standup digest
- **Slack / Teams integration** — One-click post to a standup channel directly from the results panel
- **Tone presets** — "Casual", "Formal", and "Minimal" output styles for different team cultures
- **Streaming output** — Stream the AI response token by token so the results panel fills in progressively rather than appearing all at once
- **Saved templates** — Let users define recurring tasks (e.g., "daily code review") so the AI can recognise shorthand in notes
- **Multi-language support** — Accept notes in any language and produce standups in the user's preferred output language
- **Browser extension** — A lightweight extension that pulls notes from a JIRA board, Notion page, or GitHub activity feed and pre-fills the notes textarea
