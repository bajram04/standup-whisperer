# Standup Whisperer

A workplace productivity tool that transforms messy, chaotic work notes into professional standup updates using AI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/standup-whisperer run dev` — run the frontend (port 25035)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `OPENAI_API_KEY` — OpenAI API key for standup generation

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS + shadcn/ui
- API: Express 5
- AI: OpenAI (gpt-4o-mini)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas for server validation
- `artifacts/standup-whisperer/src/pages/home.tsx` — main app UI
- `artifacts/api-server/src/routes/standup.ts` — AI generation route + examples endpoint

## Architecture decisions

- **Stateless API**: No database needed — standup generation is a pure AI transformation. Each request is self-contained.
- **OpenAI JSON mode**: Uses `response_format: { type: "json_object" }` for reliable structured output instead of parsing markdown.
- **Confidence indicators**: The AI prompt explicitly instructs extraction of confidence levels (high/medium/low) per standup item, teaching the model to flag assumptions.
- **Blocker detection**: The system prompt lists implicit blocker patterns (waiting for approval, env unavailable, etc.) so the AI catches them even without explicit labeling.
- **Contract-first**: OpenAPI spec defines all types; Orval codegen ensures the frontend and backend are always in sync.

## Product

- Paste messy work notes → get a formatted Yesterday/Today/Blockers standup
- Manager summary: 1-2 sentence executive-style summary with one-click copy
- AI Insights panel: Main Focus, Potential Risks, Suggested Next Priority
- Confidence badges on each standup item (High/Medium/Low)
- Load Example button with 4 sample note scenarios
- Copy standup and copy manager summary buttons

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run codegen after changing `lib/api-spec/openapi.yaml`
- The `GenerateStandupBody` Zod schema is auto-generated — do not hand-write it
- OpenAI `gpt-4o-mini` is used for cost-efficiency; upgrade to `gpt-4o` in the route if higher quality is needed

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
